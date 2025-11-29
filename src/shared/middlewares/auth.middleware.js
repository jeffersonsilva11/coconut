import jwt from 'jsonwebtoken'
import { prisma } from '../../config/database.js'
import { UnauthorizedError, ForbiddenError, PlanLimitError } from '../utils/errors.js'

export async function authMiddleware(request, reply) {
  try {
    const authHeader = request.headers.authorization

    if (!authHeader) {
      throw new UnauthorizedError('Missing authorization header')
    }

    // Support: Bearer <token> or Bearer <apiKey>
    const [, credential] = authHeader.split(' ')

    if (!credential) {
      throw new UnauthorizedError('Invalid authorization format')
    }

    let user

    // Check if it's an API Key (sk_live_ or sk_test_)
    if (credential.startsWith('sk_')) {
      const apiKey = await prisma.apiKey.findUnique({
        where: { key: credential, isActive: true },
        include: { user: true }
      })

      if (!apiKey) {
        throw new UnauthorizedError('Invalid API key')
      }

      // Check expiration
      if (apiKey.expiresAt && new Date() > apiKey.expiresAt) {
        throw new UnauthorizedError('API key expired')
      }

      // Update lastUsedAt (async, don't wait)
      prisma.apiKey.update({
        where: { id: apiKey.id },
        data: { lastUsedAt: new Date() }
      }).catch(() => {}) // Ignore errors

      user = apiKey.user
      request.apiKey = apiKey
      request.permissions = apiKey.permissions
    } else {
      // It's a JWT token
      const decoded = jwt.verify(credential, process.env.JWT_SECRET)
      user = await prisma.user.findUnique({
        where: { id: decoded.userId }
      })

      if (!user) {
        throw new UnauthorizedError('Invalid token')
      }

      request.permissions = {} // Full permissions for JWT
    }

    request.user = user
    request.userId = user.id
    request.userPlan = user.plan
    request.userRole = user.role

  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      throw new UnauthorizedError('Invalid token')
    }
    throw error
  }
}

// Middleware to check specific permissions
export function requirePermission(permission) {
  return async function (request, reply) {
    const { permissions, user } = request

    // Admins have all permissions
    if (user.role === 'ADMIN') return

    // Check specific permission
    if (!permissions[permission]) {
      throw new ForbiddenError(`Permission denied: ${permission}`)
    }
  }
}

// Middleware to check plan limits
export async function checkPlanLimits(request, reply) {
  const { user } = request

  // Check instance limit
  const instanceCount = await prisma.instance.count({
    where: { userId: user.id }
  })

  if (instanceCount >= user.maxInstances) {
    throw new PlanLimitError(
      'Instance limit reached for your plan',
      user.maxInstances,
      instanceCount
    )
  }

  // Check daily message limit
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const messagesToday = await prisma.message.count({
    where: {
      instance: { userId: user.id },
      direction: 'SENT',
      createdAt: { gte: today }
    }
  })

  if (messagesToday >= user.maxMessagesPerDay) {
    const tomorrow = new Date(today.getTime() + 24 * 60 * 60 * 1000)
    throw new PlanLimitError(
      'Daily message limit reached',
      user.maxMessagesPerDay,
      messagesToday
    )
  }
}

// Middleware to check instance ownership
export async function checkInstanceOwnership(request, reply) {
  const { userId, permissions, user } = request
  const instanceId = request.params.id

  // Admins can access any instance
  if (user.role === 'ADMIN') return

  // Check if instance exists and belongs to user
  const instance = await prisma.instance.findUnique({
    where: { id: instanceId }
  })

  if (!instance) {
    throw new ForbiddenError('Instance not found')
  }

  // Check if user owns the instance
  if (instance.userId !== userId) {
    // If using API key, check if it has permission for this instance
    if (permissions && permissions.instances) {
      if (!permissions.instances.includes(instanceId)) {
        throw new ForbiddenError('No permission for this instance')
      }
    } else {
      throw new ForbiddenError('No access to this instance')
    }
  }
}

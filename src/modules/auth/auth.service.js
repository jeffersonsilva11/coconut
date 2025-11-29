import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import crypto from 'crypto'
import { prisma } from '../../config/database.js'
import { UnauthorizedError, ValidationError } from '../../shared/utils/errors.js'

export class AuthService {
  static async register(email, password, name) {
    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
      where: { email }
    })

    if (existingUser) {
      throw new ValidationError('Email already registered')
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10)

    // Create user with CORE plan by default
    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        name,
        plan: 'CORE',
        maxInstances: 1,
        maxMessagesPerDay: 100,
        dataRetentionDays: 7
      }
    })

    // Generate JWT token
    const token = this.generateToken(user.id)

    return {
      userId: user.id,
      email: user.email,
      name: user.name,
      plan: user.plan,
      token
    }
  }

  static async login(email, password) {
    // Find user
    const user = await prisma.user.findUnique({
      where: { email }
    })

    if (!user) {
      throw new UnauthorizedError('Invalid credentials')
    }

    // Verify password
    const isValid = await bcrypt.compare(password, user.passwordHash)

    if (!isValid) {
      throw new UnauthorizedError('Invalid credentials')
    }

    // Generate token
    const token = this.generateToken(user.id)

    return {
      token,
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan
      }
    }
  }

  static generateToken(userId) {
    return jwt.sign(
      { userId },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    )
  }

  static async createApiKey(userId, name, permissions = {}) {
    // Generate unique API key
    const prefix = process.env.API_KEY_PREFIX || 'sk_'
    const env = process.env.NODE_ENV === 'production' ? 'live' : 'test'
    const randomPart = crypto.randomBytes(24).toString('hex')
    const key = `${prefix}${env}_${randomPart}`

    // Create API key
    const apiKey = await prisma.apiKey.create({
      data: {
        key,
        name,
        userId,
        permissions: permissions || {}
      }
    })

    return {
      id: apiKey.id,
      key: apiKey.key,
      name: apiKey.name,
      permissions: apiKey.permissions,
      createdAt: apiKey.createdAt
    }
  }

  static async listApiKeys(userId) {
    const apiKeys = await prisma.apiKey.findMany({
      where: { userId },
      select: {
        id: true,
        name: true,
        key: true,
        permissions: true,
        lastUsedAt: true,
        expiresAt: true,
        isActive: true,
        createdAt: true
      },
      orderBy: { createdAt: 'desc' }
    })

    return apiKeys
  }

  static async deleteApiKey(userId, apiKeyId) {
    // Check ownership
    const apiKey = await prisma.apiKey.findUnique({
      where: { id: apiKeyId }
    })

    if (!apiKey || apiKey.userId !== userId) {
      throw new UnauthorizedError('API key not found')
    }

    await prisma.apiKey.delete({
      where: { id: apiKeyId }
    })

    return { success: true }
  }

  static async updateApiKey(userId, apiKeyId, updates) {
    // Check ownership
    const apiKey = await prisma.apiKey.findUnique({
      where: { id: apiKeyId }
    })

    if (!apiKey || apiKey.userId !== userId) {
      throw new UnauthorizedError('API key not found')
    }

    const updatedKey = await prisma.apiKey.update({
      where: { id: apiKeyId },
      data: updates
    })

    return updatedKey
  }
}

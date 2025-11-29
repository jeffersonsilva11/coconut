import { prisma } from '../../config/database.js'
import { BaileysService } from '../../shared/services/baileys.service.js'
import { NotFoundError, PlanLimitError } from '../../shared/utils/errors.js'
import logger from '../../shared/utils/logger.js'

export class InstanceService {
  static async create(userId, name) {
    // Check user's plan limits
    const user = await prisma.user.findUnique({
      where: { id: userId }
    })

    const instanceCount = await prisma.instance.count({
      where: { userId }
    })

    if (instanceCount >= user.maxInstances) {
      throw new PlanLimitError(
        'Instance limit reached for your plan',
        user.maxInstances,
        instanceCount
      )
    }

    // Create instance
    const instance = await prisma.instance.create({
      data: {
        name,
        userId,
        status: 'DISCONNECTED'
      }
    })

    logger.info({ instanceId: instance.id, userId }, 'Instance created')

    return {
      id: instance.id,
      name: instance.name,
      status: instance.status,
      createdAt: instance.createdAt
    }
  }

  static async connect(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    // Start Baileys instance
    await BaileysService.createInstance(instanceId, userId)

    // Update status
    await prisma.instance.update({
      where: { id: instanceId },
      data: { status: 'CONNECTING' }
    })

    logger.info({ instanceId }, 'Instance connecting')

    return {
      instanceId: instance.id,
      status: 'CONNECTING',
      message: 'Instance is connecting. QR code will be generated shortly.'
    }
  }

  static async findOne(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    // Check if socket is active
    const isConnected = BaileysService.isConnected(instanceId)

    return {
      id: instance.id,
      name: instance.name,
      status: instance.status,
      phoneNumber: instance.phoneNumber,
      qrCode: instance.qrCode,
      qrCodeExpiry: instance.qrCodeExpiry,
      platform: instance.platform,
      batteryLevel: instance.batteryLevel,
      lastMessageAt: instance.lastMessageAt,
      lastReconnect: instance.lastReconnect,
      reconnectCount: instance.reconnectCount,
      isSocketActive: isConnected,
      createdAt: instance.createdAt,
      updatedAt: instance.updatedAt
    }
  }

  static async findAll(userId, { limit = 10, offset = 0, status } = {}) {
    const where = { userId }
    if (status) {
      where.status = status
    }

    const [instances, total] = await Promise.all([
      prisma.instance.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.instance.count({ where })
    ])

    return {
      instances: instances.map(inst => ({
        id: inst.id,
        name: inst.name,
        status: inst.status,
        phoneNumber: inst.phoneNumber,
        lastMessageAt: inst.lastMessageAt,
        createdAt: inst.createdAt
      })),
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    }
  }

  static async delete(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    // Disconnect Baileys instance
    await BaileysService.disconnectInstance(instanceId)

    // Delete from database (cascades to messages, webhooks, etc)
    await prisma.instance.delete({
      where: { id: instanceId }
    })

    logger.info({ instanceId, userId }, 'Instance deleted')

    return { success: true }
  }

  static async disconnect(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    await BaileysService.disconnectInstance(instanceId)

    return {
      success: true,
      message: 'Instance disconnected successfully'
    }
  }

  static async getQrCode(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    if (instance.status === 'CONNECTED') {
      return {
        status: 'CONNECTED',
        phoneNumber: instance.phoneNumber,
        message: 'Instance is already connected'
      }
    }

    if (!instance.qrCode || (instance.qrCodeExpiry && new Date() > instance.qrCodeExpiry)) {
      return {
        status: instance.status,
        qrCode: null,
        message: 'QR code expired or not available. Try connecting again.'
      }
    }

    return {
      status: instance.status,
      qrCode: instance.qrCode,
      expiresAt: instance.qrCodeExpiry
    }
  }

  static async update(instanceId, userId, data) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const updated = await prisma.instance.update({
      where: { id: instanceId },
      data: {
        name: data.name
      }
    })

    return updated
  }
}

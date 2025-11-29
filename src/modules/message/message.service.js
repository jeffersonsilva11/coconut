import { prisma } from '../../config/database.js'
import { BaileysService } from '../../shared/services/baileys.service.js'
import { NotFoundError, InstanceNotConnectedError } from '../../shared/utils/errors.js'
import logger from '../../shared/utils/logger.js'

export class MessageService {
  static async send(instanceId, userId, data) {
    // Verify instance ownership
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    if (instance.status !== 'CONNECTED') {
      throw new InstanceNotConnectedError('Instance is not connected')
    }

    // Send message via Baileys
    const message = await BaileysService.sendMessage(instanceId, data)

    return message
  }

  static async sendButtons(instanceId, userId, data) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    if (instance.status !== 'CONNECTED') {
      throw new InstanceNotConnectedError('Instance is not connected')
    }

    const message = await BaileysService.sendButtons(instanceId, data)

    return message
  }

  static async sendList(instanceId, userId, data) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    if (instance.status !== 'CONNECTED') {
      throw new InstanceNotConnectedError('Instance is not connected')
    }

    const message = await BaileysService.sendList(instanceId, data)

    return message
  }

  static async list(instanceId, userId, filters = {}) {
    // Verify instance ownership
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const {
      phone,
      direction,
      status,
      startDate,
      endDate,
      limit = 50,
      offset = 0
    } = filters

    const where = { instanceId }

    if (phone) {
      where.phone = phone.replace(/\D/g, '')
    }
    if (direction) {
      where.direction = direction
    }
    if (status) {
      where.status = status
    }
    if (startDate || endDate) {
      where.createdAt = {}
      if (startDate) where.createdAt.gte = new Date(startDate)
      if (endDate) where.createdAt.lte = new Date(endDate)
    }

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          messageId: true,
          phone: true,
          direction: true,
          type: true,
          status: true,
          text: true,
          mediaUrl: true,
          caption: true,
          createdAt: true,
          sentAt: true,
          deliveredAt: true,
          readAt: true
        }
      }),
      prisma.message.count({ where })
    ])

    return {
      messages,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    }
  }

  static async getOne(instanceId, userId, messageId) {
    const message = await prisma.message.findUnique({
      where: { id: messageId },
      include: {
        instance: true
      }
    })

    if (!message || message.instance.userId !== userId) {
      throw new NotFoundError('Message not found')
    }

    return message
  }

  static async getByPhone(instanceId, userId, phone, limit = 50) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const messages = await prisma.message.findMany({
      where: {
        instanceId,
        phone: phone.replace(/\D/g, '')
      },
      take: limit,
      orderBy: { createdAt: 'desc' }
    })

    return messages
  }

  static async getStats(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [total, sent, received, deliveredToday, failedToday] = await Promise.all([
      prisma.message.count({ where: { instanceId } }),
      prisma.message.count({ where: { instanceId, direction: 'SENT' } }),
      prisma.message.count({ where: { instanceId, direction: 'RECEIVED' } }),
      prisma.message.count({
        where: {
          instanceId,
          status: 'DELIVERED',
          createdAt: { gte: today }
        }
      }),
      prisma.message.count({
        where: {
          instanceId,
          status: 'FAILED',
          createdAt: { gte: today }
        }
      })
    ])

    return {
      total,
      sent,
      received,
      deliveredToday,
      failedToday
    }
  }
}

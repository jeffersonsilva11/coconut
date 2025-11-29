import { prisma } from '../../config/database.js'
import { NotFoundError } from '../../shared/utils/errors.js'

export class AnalyticsService {
  static async getInstanceAnalytics(instanceId, userId, period = 'last_7_days') {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const { from, to } = this.parsePeriod(period)

    const [
      messagesSent,
      messagesReceived,
      delivered,
      read,
      failed,
      topContacts
    ] = await Promise.all([
      prisma.message.count({
        where: { instanceId, direction: 'SENT', createdAt: { gte: from, lte: to } }
      }),
      prisma.message.count({
        where: { instanceId, direction: 'RECEIVED', createdAt: { gte: from, lte: to } }
      }),
      prisma.message.count({
        where: {
          instanceId,
          direction: 'SENT',
          status: { in: ['DELIVERED', 'READ'] },
          createdAt: { gte: from, lte: to }
        }
      }),
      prisma.message.count({
        where: {
          instanceId,
          status: 'READ',
          createdAt: { gte: from, lte: to }
        }
      }),
      prisma.message.count({
        where: {
          instanceId,
          status: 'FAILED',
          createdAt: { gte: from, lte: to }
        }
      }),
      prisma.message.groupBy({
        by: ['phone'],
        where: { instanceId, createdAt: { gte: from, lte: to } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        take: 10
      })
    ])

    const deliveryRate = messagesSent > 0
      ? ((delivered / messagesSent) * 100).toFixed(2)
      : 0

    const readRate = messagesSent > 0
      ? ((read / messagesSent) * 100).toFixed(2)
      : 0

    return {
      period: { from, to },
      messagesSent,
      messagesReceived,
      deliveryRate: parseFloat(deliveryRate),
      readRate: parseFloat(readRate),
      failed,
      topContacts: topContacts.map(c => ({
        phone: c.phone,
        count: c._count.id
      }))
    }
  }

  static parsePeriod(period) {
    const now = new Date()
    let from

    switch (period) {
      case 'last_7_days':
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        break
      case 'last_30_days':
        from = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
        break
      case 'last_90_days':
        from = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000)
        break
      default:
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
    }

    return { from, to: now }
  }
}

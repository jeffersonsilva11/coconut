import { prisma } from '../../config/database.js'
import { BaileysService } from '../../shared/services/baileys.service.js'
import { NotFoundError } from '../../shared/utils/errors.js'

export class HealthService {
  static async getInstanceHealth(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const isConnected = BaileysService.isConnected(instanceId)

    const errors24h = await prisma.message.count({
      where: {
        instanceId,
        status: 'FAILED',
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
      }
    })

    const status = this.determineStatus({
      instanceStatus: instance.status,
      errors24h,
      isConnected
    })

    const uptime = Date.now() - instance.createdAt.getTime()

    return {
      status,
      uptime: this.formatUptime(uptime),
      instanceStatus: instance.status,
      phoneNumber: instance.phoneNumber,
      isSocketActive: isConnected,
      lastMessageAt: instance.lastMessageAt,
      reconnectCount: instance.reconnectCount,
      errors24h,
      batteryLevel: instance.batteryLevel,
      platform: instance.platform
    }
  }

  static determineStatus({ instanceStatus, errors24h, isConnected }) {
    if (instanceStatus !== 'CONNECTED' || !isConnected) return 'down'
    if (errors24h > 100) return 'degraded'
    return 'healthy'
  }

  static formatUptime(ms) {
    const days = Math.floor(ms / (24 * 60 * 60 * 1000))
    const hours = Math.floor((ms % (24 * 60 * 60 * 1000)) / (60 * 60 * 1000))
    const minutes = Math.floor((ms % (60 * 60 * 1000)) / (60 * 1000))

    return `${days}d ${hours}h ${minutes}m`
  }

  static async getSystemHealth() {
    const [totalInstances, activeInstances, messages24h] = await Promise.all([
      prisma.instance.count(),
      prisma.instance.count({ where: { status: 'CONNECTED' } }),
      prisma.message.count({
        where: {
          createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) }
        }
      })
    ])

    return {
      status: 'healthy',
      timestamp: new Date(),
      instances: {
        total: totalInstances,
        active: activeInstances
      },
      messages24h
    }
  }
}

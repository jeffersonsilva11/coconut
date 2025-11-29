import { prisma } from '../../config/database.js'
import { NotFoundError } from '../../shared/utils/errors.js'

export class WebhookService {
  static async create(instanceId, userId, data) {
    // Verify instance ownership
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const webhook = await prisma.webhook.create({
      data: {
        instanceId,
        url: data.url,
        events: data.events || ['message.received'],
        secret: data.secret || null,
        maxRetries: data.maxRetries || 3,
        retryBackoff: data.retryBackoff || 'exponential'
      }
    })

    return webhook
  }

  static async list(instanceId, userId) {
    const instance = await prisma.instance.findUnique({
      where: { id: instanceId }
    })

    if (!instance || instance.userId !== userId) {
      throw new NotFoundError('Instance not found')
    }

    const webhooks = await prisma.webhook.findMany({
      where: { instanceId },
      orderBy: { createdAt: 'desc' }
    })

    return webhooks
  }

  static async update(instanceId, userId, webhookId, data) {
    const webhook = await prisma.webhook.findUnique({
      where: { id: webhookId },
      include: { instance: true }
    })

    if (!webhook || webhook.instance.userId !== userId) {
      throw new NotFoundError('Webhook not found')
    }

    const updated = await prisma.webhook.update({
      where: { id: webhookId },
      data: {
        url: data.url,
        events: data.events,
        secret: data.secret,
        isActive: data.isActive,
        maxRetries: data.maxRetries,
        retryBackoff: data.retryBackoff
      }
    })

    return updated
  }

  static async delete(instanceId, userId, webhookId) {
    const webhook = await prisma.webhook.findUnique({
      where: { id: webhookId },
      include: { instance: true }
    })

    if (!webhook || webhook.instance.userId !== userId) {
      throw new NotFoundError('Webhook not found')
    }

    await prisma.webhook.delete({
      where: { id: webhookId }
    })

    return { success: true }
  }

  static async getHealth(instanceId, userId, webhookId) {
    const webhook = await prisma.webhook.findUnique({
      where: { id: webhookId },
      include: { instance: true }
    })

    if (!webhook || webhook.instance.userId !== userId) {
      throw new NotFoundError('Webhook not found')
    }

    // Calculate success rate
    const totalAttempts = 100 // Could track this in database
    const successRate = webhook.failureCount > 0
      ? ((totalAttempts - webhook.failureCount) / totalAttempts * 100).toFixed(2)
      : 100

    return {
      url: webhook.url,
      isActive: webhook.isActive,
      lastSuccess: webhook.lastSuccess,
      lastFailure: webhook.lastFailure,
      failureCount: webhook.failureCount,
      avgLatency: webhook.avgLatency,
      successRate: parseFloat(successRate)
    }
  }
}

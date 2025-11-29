import { WebhookService } from './webhook.service.js'

export class WebhookController {
  static async create(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const data = request.body

    const webhook = await WebhookService.create(instanceId, userId, data)

    return reply.code(201).send({
      success: true,
      data: webhook
    })
  }

  static async list(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request

    const webhooks = await WebhookService.list(instanceId, userId)

    return reply.send({
      success: true,
      data: { webhooks }
    })
  }

  static async update(request, reply) {
    const { id: instanceId, webhookId } = request.params
    const { userId } = request
    const data = request.body

    const webhook = await WebhookService.update(instanceId, userId, webhookId, data)

    return reply.send({
      success: true,
      data: webhook
    })
  }

  static async delete(request, reply) {
    const { id: instanceId, webhookId } = request.params
    const { userId } = request

    await WebhookService.delete(instanceId, userId, webhookId)

    return reply.send({
      success: true,
      message: 'Webhook deleted successfully'
    })
  }

  static async getHealth(request, reply) {
    const { id: instanceId, webhookId } = request.params
    const { userId } = request

    const health = await WebhookService.getHealth(instanceId, userId, webhookId)

    return reply.send({
      success: true,
      data: health
    })
  }
}

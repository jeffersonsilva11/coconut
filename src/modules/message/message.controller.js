import { MessageService } from './message.service.js'

export class MessageController {
  static async send(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const data = request.body

    const message = await MessageService.send(instanceId, userId, data)

    return reply.code(201).send({
      success: true,
      data: message
    })
  }

  static async sendButtons(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const data = request.body

    const message = await MessageService.sendButtons(instanceId, userId, data)

    return reply.code(201).send({
      success: true,
      data: message
    })
  }

  static async sendList(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const data = request.body

    const message = await MessageService.sendList(instanceId, userId, data)

    return reply.code(201).send({
      success: true,
      data: message
    })
  }

  static async list(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const filters = request.query

    const result = await MessageService.list(instanceId, userId, filters)

    return reply.send({
      success: true,
      data: result
    })
  }

  static async getOne(request, reply) {
    const { id: instanceId, messageId } = request.params
    const { userId } = request

    const message = await MessageService.getOne(instanceId, userId, messageId)

    return reply.send({
      success: true,
      data: message
    })
  }

  static async getByPhone(request, reply) {
    const { id: instanceId, phone } = request.params
    const { userId } = request
    const { limit } = request.query

    const messages = await MessageService.getByPhone(
      instanceId,
      userId,
      phone,
      parseInt(limit) || 50
    )

    return reply.send({
      success: true,
      data: { messages }
    })
  }

  static async getStats(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request

    const stats = await MessageService.getStats(instanceId, userId)

    return reply.send({
      success: true,
      data: stats
    })
  }
}

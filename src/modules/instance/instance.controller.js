import { InstanceService } from './instance.service.js'

export class InstanceController {
  static async create(request, reply) {
    const { name } = request.body
    const { userId } = request

    const instance = await InstanceService.create(userId, name)

    return reply.code(201).send({
      success: true,
      data: instance
    })
  }

  static async connect(request, reply) {
    const { id } = request.params
    const { userId } = request

    const result = await InstanceService.connect(id, userId)

    return reply.send({
      success: true,
      data: result
    })
  }

  static async disconnect(request, reply) {
    const { id } = request.params
    const { userId } = request

    const result = await InstanceService.disconnect(id, userId)

    return reply.send({
      success: true,
      data: result
    })
  }

  static async get(request, reply) {
    const { id } = request.params
    const { userId } = request

    const instance = await InstanceService.findOne(id, userId)

    return reply.send({
      success: true,
      data: instance
    })
  }

  static async list(request, reply) {
    const { userId } = request
    const { limit, offset, status } = request.query

    const result = await InstanceService.findAll(userId, {
      limit: parseInt(limit) || 10,
      offset: parseInt(offset) || 0,
      status
    })

    return reply.send({
      success: true,
      data: result
    })
  }

  static async delete(request, reply) {
    const { id } = request.params
    const { userId } = request

    await InstanceService.delete(id, userId)

    return reply.send({
      success: true,
      message: 'Instance deleted successfully'
    })
  }

  static async getQrCode(request, reply) {
    const { id } = request.params
    const { userId } = request

    const result = await InstanceService.getQrCode(id, userId)

    return reply.send({
      success: true,
      data: result
    })
  }

  static async update(request, reply) {
    const { id } = request.params
    const { userId } = request
    const data = request.body

    const instance = await InstanceService.update(id, userId, data)

    return reply.send({
      success: true,
      data: instance
    })
  }
}

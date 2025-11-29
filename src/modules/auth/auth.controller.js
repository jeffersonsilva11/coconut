import { AuthService } from './auth.service.js'

export class AuthController {
  static async register(request, reply) {
    const { email, password, name } = request.body

    const result = await AuthService.register(email, password, name)

    return reply.code(201).send({
      success: true,
      data: result
    })
  }

  static async login(request, reply) {
    const { email, password } = request.body

    const result = await AuthService.login(email, password)

    return reply.send({
      success: true,
      data: result
    })
  }

  static async createApiKey(request, reply) {
    const { name, permissions } = request.body
    const { userId } = request

    const apiKey = await AuthService.createApiKey(userId, name, permissions)

    return reply.code(201).send({
      success: true,
      data: apiKey,
      message: 'Store this API key securely. It will not be shown again.'
    })
  }

  static async listApiKeys(request, reply) {
    const { userId } = request

    const apiKeys = await AuthService.listApiKeys(userId)

    return reply.send({
      success: true,
      data: { apiKeys }
    })
  }

  static async deleteApiKey(request, reply) {
    const { id } = request.params
    const { userId } = request

    await AuthService.deleteApiKey(userId, id)

    return reply.send({
      success: true,
      message: 'API key deleted successfully'
    })
  }

  static async updateApiKey(request, reply) {
    const { id } = request.params
    const { userId } = request
    const updates = request.body

    const apiKey = await AuthService.updateApiKey(userId, id, updates)

    return reply.send({
      success: true,
      data: apiKey
    })
  }

  static async me(request, reply) {
    const { user } = request

    return reply.send({
      success: true,
      data: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        plan: user.plan,
        limits: {
          maxInstances: user.maxInstances,
          maxMessagesPerDay: user.maxMessagesPerDay,
          dataRetentionDays: user.dataRetentionDays
        }
      }
    })
  }
}

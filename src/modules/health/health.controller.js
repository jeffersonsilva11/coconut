import { HealthService } from './health.service.js'

export class HealthController {
  static async getInstanceHealth(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request

    const health = await HealthService.getInstanceHealth(instanceId, userId)

    return reply.send({
      success: true,
      data: health
    })
  }

  static async getSystemHealth(request, reply) {
    const health = await HealthService.getSystemHealth()

    return reply.send({
      success: true,
      data: health
    })
  }
}

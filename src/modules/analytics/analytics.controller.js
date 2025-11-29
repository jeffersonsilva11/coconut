import { AnalyticsService } from './analytics.service.js'

export class AnalyticsController {
  static async getInstanceAnalytics(request, reply) {
    const { id: instanceId } = request.params
    const { userId } = request
    const { period } = request.query

    const analytics = await AnalyticsService.getInstanceAnalytics(
      instanceId,
      userId,
      period
    )

    return reply.send({
      success: true,
      data: analytics
    })
  }
}

import { AnalyticsController } from './analytics.controller.js'
import { authMiddleware, checkInstanceOwnership } from '../../shared/middlewares/auth.middleware.js'

export async function analyticsRoutes(fastify, options) {
  fastify.addHook('preHandler', authMiddleware)

  fastify.get('/:id/analytics', {
    preHandler: [checkInstanceOwnership]
  }, AnalyticsController.getInstanceAnalytics)
}

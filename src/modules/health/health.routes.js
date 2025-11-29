import { HealthController } from './health.controller.js'
import { authMiddleware, checkInstanceOwnership } from '../../shared/middlewares/auth.middleware.js'

export async function healthRoutes(fastify, options) {
  // System health (public)
  fastify.get('/system', HealthController.getSystemHealth)

  // Instance health (requires auth)
  fastify.get('/:id', {
    preHandler: [authMiddleware, checkInstanceOwnership]
  }, HealthController.getInstanceHealth)
}

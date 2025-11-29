import { WebhookController } from './webhook.controller.js'
import { authMiddleware, checkInstanceOwnership } from '../../shared/middlewares/auth.middleware.js'
import { createWebhookSchema, updateWebhookSchema } from './webhook.schema.js'

export async function webhookRoutes(fastify, options) {
  fastify.addHook('preHandler', authMiddleware)

  // Create webhook
  fastify.post('/:id/webhook', {
    schema: createWebhookSchema,
    preHandler: [checkInstanceOwnership]
  }, WebhookController.create)

  // List webhooks
  fastify.get('/:id/webhooks', {
    preHandler: [checkInstanceOwnership]
  }, WebhookController.list)

  // Update webhook
  fastify.put('/:id/webhook/:webhookId', {
    schema: updateWebhookSchema,
    preHandler: [checkInstanceOwnership]
  }, WebhookController.update)

  // Delete webhook
  fastify.delete('/:id/webhook/:webhookId', {
    preHandler: [checkInstanceOwnership]
  }, WebhookController.delete)

  // Get webhook health
  fastify.get('/:id/webhook/:webhookId/health', {
    preHandler: [checkInstanceOwnership]
  }, WebhookController.getHealth)
}

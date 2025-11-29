import { InstanceController } from './instance.controller.js'
import { authMiddleware, checkPlanLimits, checkInstanceOwnership } from '../../shared/middlewares/auth.middleware.js'
import {
  createInstanceSchema,
  updateInstanceSchema,
  listInstancesSchema
} from './instance.schema.js'

export async function instanceRoutes(fastify, options) {
  // All routes require authentication
  fastify.addHook('preHandler', authMiddleware)

  // Create instance
  fastify.post('/', {
    schema: createInstanceSchema,
    preHandler: [checkPlanLimits]
  }, InstanceController.create)

  // List instances
  fastify.get('/', {
    schema: listInstancesSchema
  }, InstanceController.list)

  // Get instance details
  fastify.get('/:id', {
    preHandler: [checkInstanceOwnership]
  }, InstanceController.get)

  // Update instance
  fastify.put('/:id', {
    schema: updateInstanceSchema,
    preHandler: [checkInstanceOwnership]
  }, InstanceController.update)

  // Delete instance
  fastify.delete('/:id', {
    preHandler: [checkInstanceOwnership]
  }, InstanceController.delete)

  // Connect instance (generate QR code)
  fastify.get('/:id/connect', {
    preHandler: [checkInstanceOwnership]
  }, InstanceController.connect)

  // Disconnect instance
  fastify.post('/:id/disconnect', {
    preHandler: [checkInstanceOwnership]
  }, InstanceController.disconnect)

  // Get QR code
  fastify.get('/:id/qrcode', {
    preHandler: [checkInstanceOwnership]
  }, InstanceController.getQrCode)
}

import { MessageController } from './message.controller.js'
import { authMiddleware, checkInstanceOwnership } from '../../shared/middlewares/auth.middleware.js'
import {
  sendMessageSchema,
  sendButtonsSchema,
  sendListSchema,
  listMessagesSchema
} from './message.schema.js'

export async function messageRoutes(fastify, options) {
  // All routes require authentication
  fastify.addHook('preHandler', authMiddleware)

  // Send text/media message
  fastify.post('/:id/message/send', {
    schema: sendMessageSchema,
    preHandler: [checkInstanceOwnership]
  }, MessageController.send)

  // Send button message
  fastify.post('/:id/message/buttons', {
    schema: sendButtonsSchema,
    preHandler: [checkInstanceOwnership]
  }, MessageController.sendButtons)

  // Send list message
  fastify.post('/:id/message/list', {
    schema: sendListSchema,
    preHandler: [checkInstanceOwnership]
  }, MessageController.sendList)

  // List messages
  fastify.get('/:id/messages', {
    schema: listMessagesSchema,
    preHandler: [checkInstanceOwnership]
  }, MessageController.list)

  // Get single message
  fastify.get('/:id/message/:messageId', {
    preHandler: [checkInstanceOwnership]
  }, MessageController.getOne)

  // Get messages by phone
  fastify.get('/:id/messages/phone/:phone', {
    preHandler: [checkInstanceOwnership]
  }, MessageController.getByPhone)

  // Get message stats
  fastify.get('/:id/messages/stats', {
    preHandler: [checkInstanceOwnership]
  }, MessageController.getStats)
}

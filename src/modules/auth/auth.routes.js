import { AuthController } from './auth.controller.js'
import { authMiddleware } from '../../shared/middlewares/auth.middleware.js'
import {
  registerSchema,
  loginSchema,
  createApiKeySchema,
  updateApiKeySchema
} from './auth.schema.js'

export async function authRoutes(fastify, options) {
  // Public routes
  fastify.post('/register', {
    schema: registerSchema
  }, AuthController.register)

  fastify.post('/login', {
    schema: loginSchema
  }, AuthController.login)

  // Protected routes (require authentication)
  fastify.get('/me', {
    preHandler: [authMiddleware]
  }, AuthController.me)

  // API Key management
  fastify.post('/apikey', {
    schema: createApiKeySchema,
    preHandler: [authMiddleware]
  }, AuthController.createApiKey)

  fastify.get('/apikeys', {
    preHandler: [authMiddleware]
  }, AuthController.listApiKeys)

  fastify.put('/apikey/:id', {
    schema: updateApiKeySchema,
    preHandler: [authMiddleware]
  }, AuthController.updateApiKey)

  fastify.delete('/apikey/:id', {
    preHandler: [authMiddleware]
  }, AuthController.deleteApiKey)
}

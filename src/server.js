import Fastify from 'fastify'
import cors from '@fastify/cors'
import helmet from '@fastify/helmet'
import rateLimit from '@fastify/rate-limit'
import swagger from '@fastify/swagger'
import swaggerUi from '@fastify/swagger-ui'

import { prisma } from './config/database.js'
import redis from './config/redis.js'
import logger from './shared/utils/logger.js'
import { AppError } from './shared/utils/errors.js'

// Import routes
import { authRoutes } from './modules/auth/auth.routes.js'
import { instanceRoutes } from './modules/instance/instance.routes.js'
import { messageRoutes } from './modules/message/message.routes.js'
import { webhookRoutes } from './modules/webhook/webhook.routes.js'
import { analyticsRoutes } from './modules/analytics/analytics.routes.js'
import { queueRoutes } from './modules/queue/queue.routes.js'
import { healthRoutes } from './modules/health/health.routes.js'

const fastify = Fastify({
  logger,
  trustProxy: true,
  requestIdHeader: 'x-request-id'
})

// Register plugins
await fastify.register(cors, {
  origin: process.env.CORS_ORIGIN || true,
  credentials: true
})

await fastify.register(helmet, {
  contentSecurityPolicy: false
})

await fastify.register(rateLimit, {
  max: parseInt(process.env.RATE_LIMIT_MAX) || 100,
  timeWindow: process.env.RATE_LIMIT_WINDOW || '15 minutes',
  redis
})

// Swagger documentation
await fastify.register(swagger, {
  openapi: {
    openapi: '3.0.0',
    info: {
      title: 'Coconut WhatsApp API',
      description: 'Complete WhatsApp automation API with SaaS model. Send messages, manage instances, webhooks, analytics and more.',
      version: '1.0.0',
      contact: {
        name: 'Coconut API Support',
        email: 'support@coconut-api.com'
      }
    },
    servers: [
      {
        url: process.env.API_URL || 'http://localhost:3000',
        description: process.env.NODE_ENV === 'production' ? 'Production' : 'Development'
      }
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
          description: 'JWT token from /auth/login'
        },
        apiKey: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'API Key',
          description: 'API Key with format: sk_live_xxxxx or sk_test_xxxxx'
        }
      }
    },
    tags: [
      { name: 'Auth', description: 'Authentication endpoints' },
      { name: 'Instance', description: 'WhatsApp instance management' },
      { name: 'Message', description: 'Send and receive messages' },
      { name: 'Webhook', description: 'Webhook management' },
      { name: 'Analytics', description: 'Analytics and metrics' },
      { name: 'Queue', description: 'Bulk messaging jobs' },
      { name: 'Health', description: 'Health checks' }
    ]
  }
})

await fastify.register(swaggerUi, {
  routePrefix: '/docs',
  uiConfig: {
    docExpansion: 'list',
    deepLinking: true,
    displayRequestDuration: true
  },
  staticCSP: true,
  transformSpecificationClone: true
})

// Register routes
await fastify.register(authRoutes, { prefix: '/auth' })
await fastify.register(instanceRoutes, { prefix: '/instance' })
await fastify.register(messageRoutes, { prefix: '/instance' })
await fastify.register(webhookRoutes, { prefix: '/instance' })
await fastify.register(analyticsRoutes, { prefix: '/instance' })
await fastify.register(queueRoutes, { prefix: '/queue' })
await fastify.register(healthRoutes, { prefix: '/health' })

// Root endpoint
fastify.get('/', async (request, reply) => {
  return {
    name: 'Coconut WhatsApp API',
    version: '1.0.0',
    status: 'online',
    documentation: `${process.env.API_URL || 'http://localhost:3000'}/docs`,
    endpoints: {
      auth: '/auth',
      instances: '/instance',
      messages: '/instance/:id/message',
      webhooks: '/instance/:id/webhook',
      analytics: '/instance/:id/analytics',
      queue: '/queue',
      health: '/health'
    }
  }
})

// Health check endpoint
fastify.get('/ping', async (request, reply) => {
  return {
    status: 'ok',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  }
})

// Global error handler
fastify.setErrorHandler((error, request, reply) => {
  // Log error
  fastify.log.error({
    error,
    url: request.url,
    method: request.method,
    params: request.params,
    query: request.query
  }, 'Request error')

  // Handle AppError instances
  if (error instanceof AppError) {
    return reply.code(error.statusCode).send({
      success: false,
      error: error.message,
      code: error.code,
      ...(error.details && { details: error.details })
    })
  }

  // Handle validation errors
  if (error.validation) {
    return reply.code(400).send({
      success: false,
      error: 'Validation error',
      code: 'VALIDATION_ERROR',
      details: error.validation
    })
  }

  // Handle Prisma errors
  if (error.code?.startsWith('P')) {
    return reply.code(400).send({
      success: false,
      error: 'Database error',
      code: 'DATABASE_ERROR'
    })
  }

  // Default error response
  const statusCode = error.statusCode || 500
  return reply.code(statusCode).send({
    success: false,
    error: process.env.NODE_ENV === 'production'
      ? 'Internal server error'
      : error.message,
    code: 'INTERNAL_ERROR'
  })
})

// Not found handler
fastify.setNotFoundHandler((request, reply) => {
  return reply.code(404).send({
    success: false,
    error: 'Route not found',
    code: 'NOT_FOUND',
    path: request.url
  })
})

// Graceful shutdown
const signals = ['SIGTERM', 'SIGINT']
signals.forEach(signal => {
  process.on(signal, async () => {
    fastify.log.info(`${signal} received, shutting down gracefully`)

    try {
      await fastify.close()
      await prisma.$disconnect()
      await redis.quit()
      process.exit(0)
    } catch (err) {
      fastify.log.error(err, 'Error during shutdown')
      process.exit(1)
    }
  })
})

// Start server
const start = async () => {
  try {
    // Test database connection
    await prisma.$connect()
    fastify.log.info('✅ Database connected')

    // Test Redis connection
    await redis.ping()
    fastify.log.info('✅ Redis connected')

    // Start server
    const port = parseInt(process.env.PORT) || 3000
    const host = process.env.HOST || '0.0.0.0'

    await fastify.listen({ port, host })

    fastify.log.info(`
╔═══════════════════════════════════════════════════════════╗
║                                                           ║
║   🥥 COCONUT WHATSAPP API                                 ║
║                                                           ║
║   Status: Running                                         ║
║   Port: ${port}                                              ║
║   Environment: ${process.env.NODE_ENV || 'development'}                              ║
║   Documentation: http://localhost:${port}/docs               ║
║                                                           ║
╚═══════════════════════════════════════════════════════════╝
    `)

  } catch (err) {
    fastify.log.error(err, 'Failed to start server')
    await prisma.$disconnect()
    await redis.quit()
    process.exit(1)
  }
}

start()

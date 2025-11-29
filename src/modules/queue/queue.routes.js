import { QueueController } from './queue.controller.js'
import { authMiddleware } from '../../shared/middlewares/auth.middleware.js'
import { createBulkJobSchema, listJobsSchema } from './queue.schema.js'

export async function queueRoutes(fastify, options) {
  fastify.addHook('preHandler', authMiddleware)

  // Create bulk send job
  fastify.post('/bulk-send', {
    schema: createBulkJobSchema
  }, QueueController.createBulkJob)

  // Get job status
  fastify.get('/:jobId', QueueController.getJobStatus)

  // Cancel job
  fastify.delete('/:jobId', QueueController.cancelJob)

  // List jobs
  fastify.get('/', {
    schema: listJobsSchema
  }, QueueController.listJobs)
}

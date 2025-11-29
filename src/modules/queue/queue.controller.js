import { QueueService } from '../../shared/services/queue.service.js'
import { InstanceService } from '../instance/instance.service.js'

export class QueueController {
  static async createBulkJob(request, reply) {
    const { instanceId, messages, options } = request.body
    const { userId } = request

    // Verify instance ownership
    await InstanceService.findOne(instanceId, userId)

    const job = await QueueService.addBulkSendJob(
      instanceId,
      userId,
      messages,
      options
    )

    return reply.code(201).send({
      success: true,
      data: {
        jobId: job.id,
        status: job.status,
        totalMessages: job.totalMessages,
        estimatedCompletion: job.estimatedCompletion
      }
    })
  }

  static async getJobStatus(request, reply) {
    const { jobId } = request.params
    const { userId } = request

    const job = await QueueService.getJobStatus(jobId)

    // Check ownership
    if (job.userId !== userId) {
      return reply.code(403).send({
        success: false,
        error: 'Forbidden'
      })
    }

    return reply.send({
      success: true,
      data: job
    })
  }

  static async cancelJob(request, reply) {
    const { jobId } = request.params
    const { userId } = request

    await QueueService.cancelJob(jobId, userId)

    return reply.send({
      success: true,
      message: 'Job cancelled successfully'
    })
  }

  static async listJobs(request, reply) {
    const { userId } = request
    const filters = request.query

    const result = await QueueService.listJobs(userId, filters)

    return reply.send({
      success: true,
      data: result
    })
  }
}

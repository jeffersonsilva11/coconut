import { Queue, Worker } from 'bullmq'
import crypto from 'crypto'
import redis from '../../config/redis.js'
import { prisma } from '../../config/database.js'
import { BaileysService } from './baileys.service.js'
import logger from '../utils/logger.js'

// Bulk message queue
export const bulkMessageQueue = new Queue('bulk-messages', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000
    },
    removeOnComplete: {
      age: 24 * 3600, // 24 hours
      count: 1000
    },
    removeOnFail: {
      age: 7 * 24 * 3600 // 7 days
    }
  }
})

// Webhook queue
export const webhookQueue = new Queue('webhooks', {
  connection: redis,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 1000
    },
    removeOnComplete: {
      age: 3600 // 1 hour
    }
  }
})

// Bulk message worker
const bulkMessageWorker = new Worker(
  'bulk-messages',
  async (job) => {
    const { instanceId, messages, options, queueJobId } = job.data

    logger.info({ queueJobId, total: messages.length }, 'Processing bulk message job')

    const rateLimit = options.rateLimit === 'auto' ? 1000 : options.rateLimit
    let sent = 0
    let failed = 0
    const errors = []

    // Update job status to processing
    await prisma.queueJob.update({
      where: { id: queueJobId },
      data: {
        status: 'processing',
        startedAt: new Date()
      }
    })

    for (let i = 0; i < messages.length; i++) {
      const msg = messages[i]

      try {
        await BaileysService.sendMessage(instanceId, msg)
        sent++

        // Update progress
        await prisma.queueJob.update({
          where: { id: queueJobId },
          data: { sentMessages: sent }
        })

        // Rate limiting
        if (i < messages.length - 1) {
          await new Promise(resolve => setTimeout(resolve, rateLimit))
        }

      } catch (error) {
        failed++
        errors.push({
          phone: msg.phone,
          error: error.message
        })

        logger.error({ error, phone: msg.phone }, 'Failed to send message in bulk')
      }

      // Update job progress
      const percentage = Math.round((sent + failed) / messages.length * 100)
      await job.updateProgress(percentage)
    }

    // Mark job as completed
    await prisma.queueJob.update({
      where: { id: queueJobId },
      data: {
        status: 'completed',
        sentMessages: sent,
        failedMessages: failed,
        errors: errors.length > 0 ? errors : null,
        completedAt: new Date()
      }
    })

    logger.info({ queueJobId, sent, failed }, 'Bulk message job completed')

    return { sent, failed, errors }
  },
  {
    connection: redis,
    concurrency: 3
  }
)

// Webhook worker
const webhookWorker = new Worker(
  'webhooks',
  async (job) => {
    const { webhookId, url, secret, event, data } = job.data

    const startTime = Date.now()

    try {
      const payload = {
        event,
        data,
        timestamp: new Date().toISOString()
      }

      const headers = {
        'Content-Type': 'application/json',
        'X-Coconut-Event': event,
        'User-Agent': 'Coconut-Webhook/1.0'
      }

      // Add signature if secret is provided
      if (secret) {
        const signature = crypto
          .createHmac('sha256', secret)
          .update(JSON.stringify(payload))
          .digest('hex')
        headers['X-Coconut-Signature'] = signature
      }

      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        timeout: parseInt(process.env.WEBHOOK_TIMEOUT) || 30000
      })

      const latency = Date.now() - startTime

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }

      // Update webhook success
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          lastSuccess: new Date(),
          failureCount: 0,
          avgLatency: latency
        }
      })

      logger.info({ webhookId, event, latency }, 'Webhook sent successfully')

    } catch (error) {
      // Update webhook failure
      await prisma.webhook.update({
        where: { id: webhookId },
        data: {
          lastFailure: new Date(),
          failureCount: { increment: 1 }
        }
      })

      logger.error({ error, webhookId, event }, 'Webhook failed')
      throw error // Will trigger retry
    }
  },
  {
    connection: redis,
    concurrency: 10
  }
)

// Handle worker errors
bulkMessageWorker.on('failed', (job, err) => {
  logger.error({ jobId: job.id, error: err }, 'Bulk message job failed')
})

webhookWorker.on('failed', (job, err) => {
  logger.error({ jobId: job.id, error: err }, 'Webhook job failed')
})

export class QueueService {
  static async addBulkSendJob(instanceId, userId, messages, options = {}) {
    // Calculate estimated completion
    const rateLimit = options.rateLimit === 'auto' ? 1000 : options.rateLimit
    const totalMs = messages.length * rateLimit
    const estimatedCompletion = new Date(Date.now() + totalMs)

    // Create queue job record
    const queueJob = await prisma.queueJob.create({
      data: {
        jobId: '', // Will be updated
        instanceId,
        userId,
        type: 'bulk-send',
        status: 'queued',
        totalMessages: messages.length,
        options: options,
        scheduledFor: options.schedule ? new Date(options.schedule) : null,
        estimatedCompletion
      }
    })

    // Add to BullMQ
    const priority = options.priority === 'high' ? 1 :
      options.priority === 'low' ? 10 : 5

    const delay = options.schedule ?
      new Date(options.schedule).getTime() - Date.now() : 0

    const job = await bulkMessageQueue.add(
      'send-bulk',
      {
        instanceId,
        messages,
        options,
        queueJobId: queueJob.id
      },
      {
        priority,
        delay: delay > 0 ? delay : 0
      }
    )

    // Update with BullMQ job ID
    await prisma.queueJob.update({
      where: { id: queueJob.id },
      data: { jobId: job.id }
    })

    logger.info({ queueJobId: queueJob.id, total: messages.length }, 'Bulk job created')

    return queueJob
  }

  static async getJobStatus(queueJobId) {
    const queueJob = await prisma.queueJob.findUnique({
      where: { id: queueJobId }
    })

    if (!queueJob) {
      throw new Error('Job not found')
    }

    // Get BullMQ job progress
    let progress = 0
    try {
      const job = await bulkMessageQueue.getJob(queueJob.jobId)
      if (job) {
        progress = await job.progress()
      }
    } catch (error) {
      logger.error({ error }, 'Error getting job progress')
    }

    return {
      ...queueJob,
      progress
    }
  }

  static async cancelJob(queueJobId, userId) {
    const queueJob = await prisma.queueJob.findUnique({
      where: { id: queueJobId }
    })

    if (!queueJob) {
      throw new Error('Job not found')
    }

    if (queueJob.userId !== userId) {
      throw new Error('Unauthorized')
    }

    if (['completed', 'cancelled'].includes(queueJob.status)) {
      throw new Error('Job already completed or cancelled')
    }

    // Remove from BullMQ
    const job = await bulkMessageQueue.getJob(queueJob.jobId)
    if (job) {
      await job.remove()
    }

    // Update database
    await prisma.queueJob.update({
      where: { id: queueJobId },
      data: {
        status: 'cancelled',
        completedAt: new Date()
      }
    })

    logger.info({ queueJobId }, 'Job cancelled')

    return { success: true }
  }

  static async listJobs(userId, filters = {}) {
    const { status, limit = 20, offset = 0 } = filters

    const where = { userId }
    if (status) {
      where.status = status
    }

    const [jobs, total] = await Promise.all([
      prisma.queueJob.findMany({
        where,
        take: limit,
        skip: offset,
        orderBy: { createdAt: 'desc' }
      }),
      prisma.queueJob.count({ where })
    ])

    return {
      jobs,
      total,
      limit,
      offset,
      hasMore: offset + limit < total
    }
  }
}

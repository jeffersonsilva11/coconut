export const createBulkJobSchema = {
  body: {
    type: 'object',
    required: ['instanceId', 'messages'],
    properties: {
      instanceId: {
        type: 'string',
        description: 'Instance ID to send messages from'
      },
      messages: {
        type: 'array',
        minItems: 1,
        maxItems: 10000,
        items: {
          type: 'object',
          required: ['phone', 'text'],
          properties: {
            phone: { type: 'string' },
            text: { type: 'string' },
            mediaUrl: { type: 'string' },
            caption: { type: 'string' }
          }
        }
      },
      options: {
        type: 'object',
        properties: {
          rateLimit: {
            type: ['string', 'integer'],
            description: 'Rate limit in ms between messages (or "auto")'
          },
          priority: {
            type: 'string',
            enum: ['low', 'normal', 'high'],
            default: 'normal'
          },
          schedule: {
            type: 'string',
            format: 'date-time',
            description: 'Schedule job for future execution'
          }
        }
      }
    }
  }
}

export const listJobsSchema = {
  querystring: {
    type: 'object',
    properties: {
      status: {
        type: 'string',
        enum: ['queued', 'processing', 'completed', 'failed', 'cancelled']
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 20
      },
      offset: {
        type: 'integer',
        minimum: 0,
        default: 0
      }
    }
  }
}

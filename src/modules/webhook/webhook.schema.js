export const createWebhookSchema = {
  body: {
    type: 'object',
    required: ['url', 'events'],
    properties: {
      url: {
        type: 'string',
        format: 'uri',
        description: 'Webhook URL'
      },
      events: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'string',
          enum: ['message.received', 'message.sent', 'message.status', 'instance.status']
        }
      },
      secret: {
        type: 'string',
        description: 'Secret for webhook signature verification'
      },
      maxRetries: {
        type: 'integer',
        minimum: 0,
        maximum: 10,
        default: 3
      },
      retryBackoff: {
        type: 'string',
        enum: ['exponential', 'fixed'],
        default: 'exponential'
      }
    }
  }
}

export const updateWebhookSchema = {
  body: {
    type: 'object',
    properties: {
      url: { type: 'string', format: 'uri' },
      events: {
        type: 'array',
        items: { type: 'string' }
      },
      secret: { type: 'string' },
      isActive: { type: 'boolean' },
      maxRetries: { type: 'integer' },
      retryBackoff: { type: 'string' }
    }
  }
}

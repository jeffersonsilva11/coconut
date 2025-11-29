export const sendMessageSchema = {
  body: {
    type: 'object',
    required: ['phone', 'text'],
    properties: {
      phone: {
        type: 'string',
        pattern: '^[0-9]{10,15}$',
        description: 'Phone number (digits only, with country code)'
      },
      text: {
        type: 'string',
        minLength: 1,
        description: 'Message text'
      },
      mediaUrl: {
        type: 'string',
        format: 'uri',
        description: 'Media URL (image, video, audio, document)'
      },
      caption: {
        type: 'string',
        description: 'Caption for media'
      }
    }
  }
}

export const sendButtonsSchema = {
  body: {
    type: 'object',
    required: ['phone', 'text', 'buttons'],
    properties: {
      phone: {
        type: 'string',
        pattern: '^[0-9]{10,15}$'
      },
      text: {
        type: 'string',
        minLength: 1
      },
      buttons: {
        type: 'array',
        minItems: 1,
        maxItems: 3,
        items: {
          type: 'object',
          required: ['text'],
          properties: {
            id: { type: 'string' },
            text: { type: 'string' }
          }
        }
      },
      footer: {
        type: 'string'
      }
    }
  }
}

export const sendListSchema = {
  body: {
    type: 'object',
    required: ['phone', 'title', 'sections'],
    properties: {
      phone: {
        type: 'string',
        pattern: '^[0-9]{10,15}$'
      },
      title: {
        type: 'string',
        minLength: 1
      },
      buttonText: {
        type: 'string',
        default: 'View options'
      },
      sections: {
        type: 'array',
        minItems: 1,
        items: {
          type: 'object',
          required: ['title', 'rows'],
          properties: {
            title: { type: 'string' },
            rows: {
              type: 'array',
              minItems: 1,
              items: {
                type: 'object',
                required: ['id', 'title'],
                properties: {
                  id: { type: 'string' },
                  title: { type: 'string' },
                  description: { type: 'string' }
                }
              }
            }
          }
        }
      }
    }
  }
}

export const listMessagesSchema = {
  querystring: {
    type: 'object',
    properties: {
      phone: {
        type: 'string',
        pattern: '^[0-9]{10,15}$'
      },
      direction: {
        type: 'string',
        enum: ['SENT', 'RECEIVED']
      },
      status: {
        type: 'string',
        enum: ['PENDING', 'SENT', 'DELIVERED', 'READ', 'FAILED']
      },
      startDate: {
        type: 'string',
        format: 'date-time'
      },
      endDate: {
        type: 'string',
        format: 'date-time'
      },
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 50
      },
      offset: {
        type: 'integer',
        minimum: 0,
        default: 0
      }
    }
  }
}

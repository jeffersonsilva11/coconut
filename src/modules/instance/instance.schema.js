export const createInstanceSchema = {
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        maxLength: 100,
        description: 'Instance name'
      }
    }
  }
}

export const updateInstanceSchema = {
  body: {
    type: 'object',
    properties: {
      name: {
        type: 'string',
        minLength: 1,
        maxLength: 100
      }
    }
  }
}

export const listInstancesSchema = {
  querystring: {
    type: 'object',
    properties: {
      limit: {
        type: 'integer',
        minimum: 1,
        maximum: 100,
        default: 10
      },
      offset: {
        type: 'integer',
        minimum: 0,
        default: 0
      },
      status: {
        type: 'string',
        enum: ['DISCONNECTED', 'CONNECTING', 'CONNECTED', 'QR_CODE', 'FAILED']
      }
    }
  }
}

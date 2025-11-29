export const registerSchema = {
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: {
        type: 'string',
        format: 'email',
        description: 'User email address'
      },
      password: {
        type: 'string',
        minLength: 8,
        description: 'User password (min 8 characters)'
      },
      name: {
        type: 'string',
        description: 'User full name'
      }
    }
  }
}

export const loginSchema = {
  body: {
    type: 'object',
    required: ['email', 'password'],
    properties: {
      email: {
        type: 'string',
        format: 'email'
      },
      password: {
        type: 'string'
      }
    }
  }
}

export const createApiKeySchema = {
  body: {
    type: 'object',
    required: ['name'],
    properties: {
      name: {
        type: 'string',
        description: 'API key name/description'
      },
      permissions: {
        type: 'object',
        description: 'Permissions for this API key',
        properties: {
          instances: {
            type: 'array',
            items: { type: 'string' },
            description: 'Allowed instance IDs'
          },
          canCreate: {
            type: 'boolean',
            description: 'Can create new instances'
          },
          canDelete: {
            type: 'boolean',
            description: 'Can delete instances'
          }
        }
      }
    }
  }
}

export const updateApiKeySchema = {
  body: {
    type: 'object',
    properties: {
      name: { type: 'string' },
      permissions: { type: 'object' },
      isActive: { type: 'boolean' },
      expiresAt: {
        type: 'string',
        format: 'date-time'
      }
    }
  }
}

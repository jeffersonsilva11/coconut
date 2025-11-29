# Coconut API - Usage Examples

## Table of Contents

1. [Authentication](#authentication)
2. [Instance Management](#instance-management)
3. [Sending Messages](#sending-messages)
4. [Webhooks](#webhooks)
5. [Bulk Messaging](#bulk-messaging)
6. [Analytics](#analytics)

## Authentication

### Register New User

```bash
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!",
    "name": "John Doe"
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "userId": "uuid-here",
    "email": "john@example.com",
    "name": "John Doe",
    "plan": "CORE",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### Create API Key

```bash
curl -X POST http://localhost:3000/auth/apikey \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Production API Key",
    "permissions": {
      "canCreate": true,
      "canDelete": false
    }
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "key": "sk_live_EXAMPLE_KEY_NOT_REAL_a1b2c3d4",
    "name": "Production API Key",
    "permissions": { "canCreate": true, "canDelete": false },
    "createdAt": "2024-01-15T10:30:00Z"
  },
  "message": "Store this API key securely. It will not be shown again."
}
```

## Instance Management

### Create Instance

```bash
curl -X POST http://localhost:3000/instance \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{ "name": "Main WhatsApp" }'
```

### Connect Instance and Get QR Code

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/connect \
  -H "Authorization: Bearer sk_live_xxx"
```

Response:
```json
{
  "success": true,
  "data": {
    "instanceId": "uuid-here",
    "status": "CONNECTING",
    "message": "Instance is connecting. QR code will be generated shortly."
  }
}
```

### Get QR Code

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/qrcode \
  -H "Authorization: Bearer sk_live_xxx"
```

Response:
```json
{
  "success": true,
  "data": {
    "status": "QR_CODE",
    "qrCode": "data:image/png;base64,iVBORw0KGgoAAAANS...",
    "expiresAt": "2024-01-15T10:31:00Z"
  }
}
```

### List Instances

```bash
curl -X GET "http://localhost:3000/instance?limit=10&offset=0" \
  -H "Authorization: Bearer sk_live_xxx"
```

## Sending Messages

### Text Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/send \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "text": "Hello! This is a test message from Coconut API."
  }'
```

### Image Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/send \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "mediaUrl": "https://example.com/image.jpg",
    "caption": "Check out this image!"
  }'
```

### Button Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/buttons \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "text": "What would you like to do?",
    "buttons": [
      { "id": "buy", "text": "Buy Now" },
      { "id": "info", "text": "More Info" },
      { "id": "cancel", "text": "Cancel" }
    ],
    "footer": "Choose an option above"
  }'
```

### List Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/list \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "title": "Product Catalog",
    "buttonText": "View Products",
    "sections": [
      {
        "title": "Electronics",
        "rows": [
          { "id": "laptop", "title": "Laptop", "description": "$999" },
          { "id": "phone", "title": "Phone", "description": "$699" }
        ]
      },
      {
        "title": "Accessories",
        "rows": [
          { "id": "case", "title": "Phone Case", "description": "$29" },
          { "id": "charger", "title": "Charger", "description": "$39" }
        ]
      }
    ]
  }'
```

### Get Message History

```bash
curl -X GET "http://localhost:3000/instance/INSTANCE_ID/messages?phone=5511999999999&limit=50" \
  -H "Authorization: Bearer sk_live_xxx"
```

## Webhooks

### Create Webhook

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/webhook \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-domain.com/webhook/whatsapp",
    "events": ["message.received", "message.status"],
    "secret": "your_webhook_secret_123",
    "maxRetries": 3
  }'
```

### Webhook Payload Example

When a message is received, your webhook will receive:

```json
{
  "event": "message.received",
  "data": {
    "messageId": "uuid-here",
    "phone": "5511999999999",
    "text": "Hello!",
    "type": "TEXT",
    "timestamp": "2024-01-15T10:30:00Z"
  },
  "timestamp": "2024-01-15T10:30:00Z"
}
```

Headers included:
```
Content-Type: application/json
X-Coconut-Event: message.received
X-Coconut-Signature: abc123...
User-Agent: Coconut-Webhook/1.0
```

### Verify Webhook Signature (Node.js)

```javascript
const crypto = require('crypto')

function verifyWebhookSignature(payload, signature, secret) {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(JSON.stringify(payload))
    .digest('hex')

  return signature === expectedSignature
}

// Express.js example
app.post('/webhook/whatsapp', (req, res) => {
  const signature = req.headers['x-coconut-signature']
  const secret = 'your_webhook_secret_123'

  if (verifyWebhookSignature(req.body, signature, secret)) {
    console.log('Valid webhook:', req.body)
    res.status(200).send('OK')
  } else {
    res.status(401).send('Invalid signature')
  }
})
```

### List Webhooks

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/webhooks \
  -H "Authorization: Bearer sk_live_xxx"
```

### Get Webhook Health

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/webhook/WEBHOOK_ID/health \
  -H "Authorization: Bearer sk_live_xxx"
```

## Bulk Messaging

### Send Bulk Messages

```bash
curl -X POST http://localhost:3000/queue/bulk-send \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "instanceId": "INSTANCE_ID",
    "messages": [
      { "phone": "5511111111111", "text": "Hello Customer 1!" },
      { "phone": "5522222222222", "text": "Hello Customer 2!" },
      { "phone": "5533333333333", "text": "Hello Customer 3!" }
    ],
    "options": {
      "rateLimit": 1000,
      "priority": "normal"
    }
  }'
```

Response:
```json
{
  "success": true,
  "data": {
    "jobId": "uuid-here",
    "status": "queued",
    "totalMessages": 3,
    "estimatedCompletion": "2024-01-15T10:35:00Z"
  }
}
```

### Check Job Status

```bash
curl -X GET http://localhost:3000/queue/JOB_ID \
  -H "Authorization: Bearer sk_live_xxx"
```

Response:
```json
{
  "success": true,
  "data": {
    "id": "uuid-here",
    "status": "processing",
    "totalMessages": 3,
    "sentMessages": 2,
    "failedMessages": 0,
    "progress": 66,
    "estimatedCompletion": "2024-01-15T10:35:00Z"
  }
}
```

### Schedule Bulk Send

```bash
curl -X POST http://localhost:3000/queue/bulk-send \
  -H "Authorization: Bearer sk_live_xxx" \
  -H "Content-Type: application/json" \
  -d '{
    "instanceId": "INSTANCE_ID",
    "messages": [...],
    "options": {
      "rateLimit": "auto",
      "priority": "high",
      "schedule": "2024-01-15T14:00:00Z"
    }
  }'
```

## Analytics

### Get Instance Analytics

```bash
curl -X GET "http://localhost:3000/instance/INSTANCE_ID/analytics?period=last_7_days" \
  -H "Authorization: Bearer sk_live_xxx"
```

Response:
```json
{
  "success": true,
  "data": {
    "period": {
      "from": "2024-01-08T10:30:00Z",
      "to": "2024-01-15T10:30:00Z"
    },
    "messagesSent": 1250,
    "messagesReceived": 890,
    "deliveryRate": 98.5,
    "readRate": 76.3,
    "failed": 18,
    "topContacts": [
      { "phone": "5511999999999", "count": 45 },
      { "phone": "5511888888888", "count": 38 }
    ]
  }
}
```

### Get Message Stats

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/messages/stats \
  -H "Authorization: Bearer sk_live_xxx"
```

### Get Health Check

```bash
curl -X GET http://localhost:3000/health/INSTANCE_ID \
  -H "Authorization: Bearer sk_live_xxx"
```

Response:
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "uptime": "5d 12h 30m",
    "instanceStatus": "CONNECTED",
    "phoneNumber": "5511999999999",
    "isSocketActive": true,
    "lastMessageAt": "2024-01-15T10:25:00Z",
    "reconnectCount": 2,
    "errors24h": 5,
    "batteryLevel": 85,
    "platform": "android"
  }
}
```

## Complete Integration Example (Node.js)

```javascript
import axios from 'axios'

const API_URL = 'http://localhost:3000'
const API_KEY = 'sk_live_your_api_key_here'

class CoconutAPI {
  constructor(apiKey) {
    this.client = axios.create({
      baseURL: API_URL,
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      }
    })
  }

  async createInstance(name) {
    const { data } = await this.client.post('/instance', { name })
    return data.data
  }

  async connectInstance(instanceId) {
    const { data } = await this.client.get(`/instance/${instanceId}/connect`)
    return data.data
  }

  async sendMessage(instanceId, phone, text) {
    const { data } = await this.client.post(
      `/instance/${instanceId}/message/send`,
      { phone, text }
    )
    return data.data
  }

  async getAnalytics(instanceId, period = 'last_7_days') {
    const { data } = await this.client.get(
      `/instance/${instanceId}/analytics`,
      { params: { period } }
    )
    return data.data
  }
}

// Usage
const coconut = new CoconutAPI(API_KEY)

// Create and connect instance
const instance = await coconut.createInstance('My WhatsApp')
console.log('Instance created:', instance.id)

const connection = await coconut.connectInstance(instance.id)
console.log('QR Code:', connection.qrCode)

// Send message (after scanning QR code)
const message = await coconut.sendMessage(
  instance.id,
  '5511999999999',
  'Hello from Coconut API!'
)
console.log('Message sent:', message.id)

// Get analytics
const analytics = await coconut.getAnalytics(instance.id)
console.log('Analytics:', analytics)
```

## Error Handling

All errors follow this format:

```json
{
  "success": false,
  "error": "Error message here",
  "code": "ERROR_CODE"
}
```

Common error codes:
- `UNAUTHORIZED` (401)
- `FORBIDDEN` (403)
- `NOT_FOUND` (404)
- `VALIDATION_ERROR` (400)
- `RATE_LIMIT` (429)
- `INSTANCE_NOT_CONNECTED` (400)
- `PLAN_LIMIT` (429)

Example error handling:

```javascript
try {
  await coconut.sendMessage(instanceId, phone, text)
} catch (error) {
  if (error.response?.data?.code === 'INSTANCE_NOT_CONNECTED') {
    console.log('Instance is not connected. Please scan QR code.')
  } else if (error.response?.data?.code === 'PLAN_LIMIT') {
    console.log('Daily message limit reached. Upgrade your plan.')
  } else {
    console.error('Error:', error.response?.data?.error)
  }
}
```

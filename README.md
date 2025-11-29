# 🥥 Coconut WhatsApp API

A complete, production-ready WhatsApp automation API with SaaS capabilities. Built with Node.js, Fastify, PostgreSQL, Redis, and Baileys.

## ✨ Features

- 📱 **Multi-Instance Management** - Manage multiple WhatsApp connections
- 💬 **Advanced Messaging** - Text, media, buttons, lists, and more
- 🔄 **Webhooks** - Real-time event notifications
- 📊 **Analytics** - Comprehensive metrics and insights
- 🚀 **Bulk Messaging** - Queue-based bulk message sending
- 🔐 **Authentication** - JWT tokens and API keys with RBAC
- 📈 **SaaS Ready** - Multi-tenant with plan-based limits
- 🏥 **Health Checks** - Monitor instance and system health
- 📚 **API Documentation** - Auto-generated Swagger/OpenAPI docs

## 🛠 Tech Stack

- **Runtime:** Node.js 20+
- **Framework:** Fastify
- **Database:** PostgreSQL 16
- **Cache/Queue:** Redis + BullMQ
- **ORM:** Prisma
- **WhatsApp:** @whiskeysockets/baileys
- **Auth:** JWT + API Keys
- **Validation:** Zod (via Fastify schemas)
- **Containerization:** Docker + Docker Compose

## 🚀 Quick Start

### Prerequisites

- Node.js 20+
- Docker and Docker Compose
- PostgreSQL 16 (or use Docker)
- Redis 7 (or use Docker)

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd coconut-api
```

2. **Install dependencies**
```bash
npm install
```

3. **Setup environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Start services with Docker Compose**
```bash
npm run docker:up
```

This will start:
- PostgreSQL on port 5432
- Redis on port 6379
- Coconut API on port 3000

5. **Run database migrations**
```bash
npm run prisma:migrate
```

6. **Start development server**
```bash
npm run dev
```

Visit http://localhost:3000/docs for API documentation.

## 📋 Environment Variables

```env
# Application
NODE_ENV=development
PORT=3000
API_URL=http://localhost:3000

# Database
DATABASE_URL=postgresql://coconut:coconut_secret@localhost:5432/coconut_db

# Redis
REDIS_URL=redis://localhost:6379

# Auth
JWT_SECRET=your_super_secret_jwt_key_change_this
JWT_EXPIRES_IN=7d
API_KEY_PREFIX=sk_

# Rate Limiting
RATE_LIMIT_WINDOW=15m
RATE_LIMIT_MAX=100

# Baileys
BAILEYS_BROWSER_NAME=Coconut API
BAILEYS_BROWSER_VERSION=1.0.0

# Webhooks
WEBHOOK_TIMEOUT=30000
WEBHOOK_MAX_RETRIES=3
```

## 📖 API Usage

### 1. Register and Login

```bash
# Register
curl -X POST http://localhost:3000/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword",
    "name": "John Doe"
  }'

# Response: { "success": true, "data": { "userId": "...", "token": "..." } }

# Login
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "user@example.com",
    "password": "securepassword"
  }'
```

### 2. Create API Key

```bash
curl -X POST http://localhost:3000/auth/apikey \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Production Key",
    "permissions": {
      "canCreate": true,
      "canDelete": true
    }
  }'

# Response: { "success": true, "data": { "key": "sk_live_xxxxx..." } }
```

### 3. Create WhatsApp Instance

```bash
curl -X POST http://localhost:3000/instance \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{ "name": "My WhatsApp Instance" }'
```

### 4. Connect Instance (Get QR Code)

```bash
curl -X GET http://localhost:3000/instance/INSTANCE_ID/connect \
  -H "Authorization: Bearer sk_live_xxxxx"

# Response includes QR code as base64 image
```

### 5. Send Message

```bash
# Text message
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/send \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "text": "Hello from Coconut API!"
  }'

# Message with media
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/send \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "text": "Check this image",
    "mediaUrl": "https://example.com/image.jpg",
    "caption": "Amazing photo"
  }'
```

### 6. Send Button Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/buttons \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "text": "Choose an option:",
    "buttons": [
      { "id": "opt1", "text": "Option 1" },
      { "id": "opt2", "text": "Option 2" }
    ],
    "footer": "Powered by Coconut API"
  }'
```

### 7. Send List Message

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/message/list \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "phone": "5511999999999",
    "title": "Menu",
    "buttonText": "View Options",
    "sections": [
      {
        "title": "Main Menu",
        "rows": [
          { "id": "item1", "title": "Item 1", "description": "Description 1" },
          { "id": "item2", "title": "Item 2", "description": "Description 2" }
        ]
      }
    ]
  }'
```

### 8. Setup Webhook

```bash
curl -X POST http://localhost:3000/instance/INSTANCE_ID/webhook \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-domain.com/webhook",
    "events": ["message.received", "message.status"],
    "secret": "your_webhook_secret"
  }'
```

### 9. Bulk Send Messages

```bash
curl -X POST http://localhost:3000/queue/bulk-send \
  -H "Authorization: Bearer sk_live_xxxxx" \
  -H "Content-Type: application/json" \
  -d '{
    "instanceId": "INSTANCE_ID",
    "messages": [
      { "phone": "5511111111111", "text": "Message 1" },
      { "phone": "5522222222222", "text": "Message 2" },
      { "phone": "5533333333333", "text": "Message 3" }
    ],
    "options": {
      "rateLimit": 1000,
      "priority": "normal"
    }
  }'
```

### 10. Get Analytics

```bash
curl -X GET "http://localhost:3000/instance/INSTANCE_ID/analytics?period=last_7_days" \
  -H "Authorization: Bearer sk_live_xxxxx"
```

## 🏗 Project Structure

```
coconut-api/
├── src/
│   ├── config/              # Configuration files
│   │   ├── database.js
│   │   └── redis.js
│   ├── modules/             # Feature modules
│   │   ├── auth/
│   │   ├── instance/
│   │   ├── message/
│   │   ├── webhook/
│   │   ├── analytics/
│   │   ├── queue/
│   │   └── health/
│   ├── shared/              # Shared utilities
│   │   ├── middlewares/
│   │   ├── services/
│   │   └── utils/
│   └── server.js            # Main entry point
├── prisma/
│   └── schema.prisma        # Database schema
├── docker-compose.yml
├── Dockerfile
└── package.json
```

## 🔒 Authentication

The API supports two authentication methods:

1. **JWT Tokens** - For web applications and temporary access
   - Obtained via `/auth/login`
   - Expires after 7 days (configurable)

2. **API Keys** - For server-to-server communication
   - Format: `sk_live_xxxxx` or `sk_test_xxxxx`
   - Never expires (unless manually set)
   - Supports fine-grained permissions

Use in requests:
```bash
Authorization: Bearer YOUR_TOKEN_OR_API_KEY
```

## 📊 SaaS Plans

The system supports 4 plans:

| Plan | Max Instances | Max Messages/Day | Data Retention |
|------|--------------|------------------|----------------|
| CORE | 1 | 100 | 7 days |
| STARTER | 3 | 1,000 | 30 days |
| PRO | 10 | 10,000 | 90 days |
| ENTERPRISE | Unlimited | Unlimited | Unlimited |

## 🔔 Webhook Events

Available webhook events:

- `message.received` - New message received
- `message.sent` - Message sent successfully
- `message.status` - Message status updated (delivered, read)
- `instance.status` - Instance status changed

Webhook payload example:
```json
{
  "event": "message.received",
  "data": {
    "messageId": "...",
    "phone": "5511999999999",
    "text": "Hello!",
    "timestamp": "2024-01-01T12:00:00Z"
  },
  "timestamp": "2024-01-01T12:00:00Z"
}
```

## 🧪 Testing

```bash
# Run tests
npm test

# Run tests with coverage
npm run test:coverage
```

## 📈 Monitoring

### Health Checks

- System health: `GET /health/system`
- Instance health: `GET /health/:instanceId`
- Application ping: `GET /ping`

### Logs

Logs are stored in `./logs/` directory and use Pino logger.

## 🚢 Deployment

### Production Checklist

- [ ] Set `NODE_ENV=production`
- [ ] Change `JWT_SECRET` to a strong random value
- [ ] Update `DATABASE_URL` with production credentials
- [ ] Configure CORS origins
- [ ] Enable HTTPS
- [ ] Setup monitoring (Sentry, etc.)
- [ ] Configure backups for PostgreSQL
- [ ] Setup Redis persistence
- [ ] Review rate limits
- [ ] Setup log aggregation

### Docker Production

```bash
docker-compose up -d
```

### Manual Deployment

```bash
# Build
npm ci --only=production
npm run prisma:generate

# Run migrations
npm run prisma:migrate

# Start
npm start
```

## 🤝 Contributing

Contributions are welcome! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:

- GitHub Issues: [Create an issue](https://github.com/yourusername/coconut-api/issues)
- Documentation: http://localhost:3000/docs
- Email: support@coconut-api.com

## 🙏 Acknowledgments

- [Baileys](https://github.com/WhiskeySockets/Baileys) - WhatsApp Web API
- [Fastify](https://www.fastify.io/) - Fast web framework
- [Prisma](https://www.prisma.io/) - Next-generation ORM
- [BullMQ](https://docs.bullmq.io/) - Premium message queue

---

Made with ❤️ by the Coconut Team

import makeWASocket, {
  DisconnectReason,
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion
} from '@whiskeysockets/baileys'
import { Boom } from '@hapi/boom'
import QRCode from 'qrcode'
import { prisma } from '../../config/database.js'
import logger from '../utils/logger.js'

const activeSockets = new Map() // instanceId -> socket

export class BaileysService {
  static async createInstance(instanceId, userId) {
    try {
      logger.info({ instanceId }, 'Creating Baileys instance')

      // Load or create session
      const { state, saveCreds } = await useMultiFileAuthState(
        `./sessions/${instanceId}`
      )

      // Get latest Baileys version
      const { version } = await fetchLatestBaileysVersion()

      // Create socket
      const socket = makeWASocket({
        version,
        auth: {
          creds: state.creds,
          keys: makeCacheableSignalKeyStore(state.keys, logger)
        },
        printQRInTerminal: false,
        logger,
        browser: [
          process.env.BAILEYS_BROWSER_NAME || 'Coconut API',
          'Chrome',
          process.env.BAILEYS_BROWSER_VERSION || '1.0.0'
        ],
        getMessage: async (key) => {
          return { conversation: 'Message not available' }
        }
      })

      // Store socket
      activeSockets.set(instanceId, socket)

      // Event: Connection update
      socket.ev.on('connection.update', async (update) => {
        await this.handleConnectionUpdate(instanceId, userId, update, socket)
      })

      // Event: Credentials update
      socket.ev.on('creds.update', saveCreds)

      // Event: New messages
      socket.ev.on('messages.upsert', async ({ messages, type }) => {
        for (const msg of messages) {
          if (type === 'notify' && !msg.key.fromMe) {
            await this.handleIncomingMessage(instanceId, msg)
          }
        }
      })

      // Event: Message status update
      socket.ev.on('messages.update', async (updates) => {
        for (const update of updates) {
          await this.handleMessageStatusUpdate(instanceId, update)
        }
      })

      return socket

    } catch (error) {
      logger.error({ error, instanceId }, 'Failed to create Baileys instance')
      throw error
    }
  }

  static async handleConnectionUpdate(instanceId, userId, update, socket) {
    const { connection, lastDisconnect, qr } = update

    logger.info({ instanceId, connection }, 'Connection update')

    try {
      // QR Code received
      if (qr) {
        const qrCodeData = await QRCode.toDataURL(qr)

        await prisma.instance.update({
          where: { id: instanceId },
          data: {
            status: 'QR_CODE',
            qrCode: qrCodeData,
            qrCodeExpiry: new Date(Date.now() + 60 * 1000) // 60 seconds
          }
        })

        logger.info({ instanceId }, 'QR Code generated')
      }

      // Connection closed
      if (connection === 'close') {
        const shouldReconnect =
          lastDisconnect?.error instanceof Boom &&
          lastDisconnect.error.output.statusCode !== DisconnectReason.loggedOut

        logger.warn({
          instanceId,
          shouldReconnect,
          reason: lastDisconnect?.error?.output?.statusCode
        }, 'Connection closed')

        if (shouldReconnect) {
          await prisma.instance.update({
            where: { id: instanceId },
            data: {
              status: 'CONNECTING',
              reconnectCount: { increment: 1 }
            }
          })

          // Reconnect after delay
          setTimeout(() => {
            this.createInstance(instanceId, userId)
          }, 5000)
        } else {
          await prisma.instance.update({
            where: { id: instanceId },
            data: {
              status: 'DISCONNECTED',
              qrCode: null
            }
          })
          activeSockets.delete(instanceId)
        }
      }

      // Connection open
      if (connection === 'open') {
        const phoneNumber = socket.user?.id?.split(':')[0]

        await prisma.instance.update({
          where: { id: instanceId },
          data: {
            status: 'CONNECTED',
            phoneNumber,
            qrCode: null,
            lastReconnect: new Date(),
            platform: socket.user?.platform || null
          }
        })

        logger.info({ instanceId, phoneNumber }, 'Instance connected')
      }
    } catch (error) {
      logger.error({ error, instanceId }, 'Error handling connection update')
    }
  }

  static async sendMessage(instanceId, { phone, text, mediaUrl, caption }) {
    const socket = activeSockets.get(instanceId)

    if (!socket) {
      throw new Error('Instance not connected')
    }

    const jid = phone.includes('@') ? phone : `${phone}@s.whatsapp.net`

    let content = {}

    if (mediaUrl) {
      const type = this.detectMediaType(mediaUrl)
      content[type] = { url: mediaUrl }
      if (caption) content[type].caption = caption
    } else {
      content = { text }
    }

    const sent = await socket.sendMessage(jid, content)

    // Save to database
    const message = await prisma.message.create({
      data: {
        instanceId,
        messageId: sent.key.id,
        phone: phone.replace(/\D/g, ''),
        direction: 'SENT',
        type: mediaUrl ? this.detectMediaType(mediaUrl).toUpperCase() : 'TEXT',
        text,
        mediaUrl,
        caption,
        status: 'SENT',
        sentAt: new Date()
      }
    })

    logger.info({ instanceId, messageId: message.id, phone }, 'Message sent')

    return message
  }

  static async sendButtons(instanceId, { phone, text, buttons, footer }) {
    const socket = activeSockets.get(instanceId)
    if (!socket) throw new Error('Instance not connected')

    const jid = phone.includes('@') ? phone : `${phone}@s.whatsapp.net`

    const buttonMessage = {
      text,
      footer: footer || 'Powered by Coconut API',
      buttons: buttons.map((btn, index) => ({
        buttonId: btn.id || `btn_${index}`,
        buttonText: { displayText: btn.text },
        type: 1
      })),
      headerType: 1
    }

    const sent = await socket.sendMessage(jid, buttonMessage)

    const message = await prisma.message.create({
      data: {
        instanceId,
        messageId: sent.key.id,
        phone: phone.replace(/\D/g, ''),
        direction: 'SENT',
        type: 'BUTTON',
        text,
        metadata: { buttons, footer },
        status: 'SENT',
        sentAt: new Date()
      }
    })

    return message
  }

  static async sendList(instanceId, { phone, title, buttonText, sections }) {
    const socket = activeSockets.get(instanceId)
    if (!socket) throw new Error('Instance not connected')

    const jid = phone.includes('@') ? phone : `${phone}@s.whatsapp.net`

    const listMessage = {
      text: title,
      footer: 'Powered by Coconut API',
      title,
      buttonText: buttonText || 'View options',
      sections
    }

    const sent = await socket.sendMessage(jid, listMessage)

    const message = await prisma.message.create({
      data: {
        instanceId,
        messageId: sent.key.id,
        phone: phone.replace(/\D/g, ''),
        direction: 'SENT',
        type: 'LIST',
        text: title,
        metadata: { sections, buttonText },
        status: 'SENT',
        sentAt: new Date()
      }
    })

    return message
  }

  static async handleIncomingMessage(instanceId, msg) {
    try {
      const phone = msg.key.remoteJid?.split('@')[0]
      const text = msg.message?.conversation ||
        msg.message?.extendedTextMessage?.text ||
        msg.message?.imageMessage?.caption ||
        msg.message?.videoMessage?.caption ||
        'Media message'

      const message = await prisma.message.create({
        data: {
          instanceId,
          messageId: msg.key.id,
          phone,
          direction: 'RECEIVED',
          type: this.getMessageType(msg.message),
          text,
          status: 'DELIVERED',
          deliveredAt: new Date()
        }
      })

      logger.info({ instanceId, messageId: message.id, phone }, 'Message received')

      // Trigger webhooks
      await this.triggerWebhooks(instanceId, 'message.received', {
        messageId: message.id,
        phone,
        text,
        type: message.type,
        timestamp: new Date()
      })

      // Update lastMessageAt
      await prisma.instance.update({
        where: { id: instanceId },
        data: { lastMessageAt: new Date() }
      })

    } catch (error) {
      logger.error({ error, instanceId }, 'Error handling incoming message')
    }
  }

  static async handleMessageStatusUpdate(instanceId, update) {
    try {
      const { key, update: status } = update

      const updateData = {}

      if (status.status === 3) { // DELIVERED
        updateData.status = 'DELIVERED'
        updateData.deliveredAt = new Date()
      } else if (status.status === 4) { // READ
        updateData.status = 'READ'
        updateData.readAt = new Date()
      }

      if (Object.keys(updateData).length > 0) {
        await prisma.message.updateMany({
          where: { messageId: key.id },
          data: updateData
        })

        // Trigger webhooks
        await this.triggerWebhooks(instanceId, 'message.status', {
          messageId: key.id,
          status: updateData.status
        })
      }
    } catch (error) {
      logger.error({ error, instanceId }, 'Error handling message status update')
    }
  }

  static async triggerWebhooks(instanceId, event, data) {
    try {
      const webhooks = await prisma.webhook.findMany({
        where: {
          instanceId,
          isActive: true,
          events: { has: event }
        }
      })

      for (const webhook of webhooks) {
        // Import webhook queue dynamically to avoid circular dependency
        const { webhookQueue } = await import('./queue.service.js')

        await webhookQueue.add('send-webhook', {
          webhookId: webhook.id,
          url: webhook.url,
          secret: webhook.secret,
          event,
          data
        })
      }
    } catch (error) {
      logger.error({ error, instanceId, event }, 'Error triggering webhooks')
    }
  }

  static detectMediaType(url) {
    const ext = url.split('.').pop().toLowerCase()
    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image'
    if (['mp4', 'avi', 'mov', '3gp'].includes(ext)) return 'video'
    if (['mp3', 'ogg', 'wav', 'aac'].includes(ext)) return 'audio'
    return 'document'
  }

  static getMessageType(message) {
    if (message.conversation || message.extendedTextMessage) return 'TEXT'
    if (message.imageMessage) return 'IMAGE'
    if (message.videoMessage) return 'VIDEO'
    if (message.audioMessage) return 'AUDIO'
    if (message.documentMessage) return 'DOCUMENT'
    if (message.contactMessage) return 'CONTACT'
    if (message.locationMessage) return 'LOCATION'
    return 'TEXT'
  }

  static getSocket(instanceId) {
    return activeSockets.get(instanceId)
  }

  static async disconnectInstance(instanceId) {
    const socket = activeSockets.get(instanceId)
    if (socket) {
      await socket.logout()
      activeSockets.delete(instanceId)

      await prisma.instance.update({
        where: { id: instanceId },
        data: { status: 'DISCONNECTED' }
      })

      logger.info({ instanceId }, 'Instance disconnected')
    }
  }

  static isConnected(instanceId) {
    const socket = activeSockets.get(instanceId)
    return socket && socket.user
  }

  static getActiveSockets() {
    return activeSockets
  }
}

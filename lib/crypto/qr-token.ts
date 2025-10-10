// QR Token generation and validation utilities
import crypto from "crypto"

const QR_SECRET = process.env.QR_SECRET || "your-secret-key-change-in-production"
const ALGORITHM = "aes-256-gcm"

interface QRPayload {
  ticketId: string
  eventId: string
  issuedAt: number
  nonce: string
}

/**
 * Generate a secure QR token for a ticket
 */
export function generateQrToken(ticketId: string, eventId: string): string {
  const payload: QRPayload = {
    ticketId,
    eventId,
    issuedAt: Date.now(),
    nonce: crypto.randomBytes(16).toString("hex"),
  }

  const payloadString = JSON.stringify(payload)
  const hmac = crypto.createHmac("sha256", QR_SECRET).update(payloadString).digest("base64url")

  const token = `${Buffer.from(payloadString).toString("base64url")}.${hmac}`
  return token
}

/**
 * Verify and decode a QR token
 */
export function verifyQrToken(token: string): QRPayload | null {
  try {
    const [payloadEncoded, hmacProvided] = token.split(".")

    if (!payloadEncoded || !hmacProvided) {
      return null
    }

    const payloadString = Buffer.from(payloadEncoded, "base64url").toString("utf-8")
    const hmacCalculated = crypto.createHmac("sha256", QR_SECRET).update(payloadString).digest("base64url")

    // Verify HMAC
    if (hmacCalculated !== hmacProvided) {
      return null
    }

    const payload: QRPayload = JSON.parse(payloadString)

    // Verify token age (valid for 1 year)
    const oneYear = 365 * 24 * 60 * 60 * 1000
    if (Date.now() - payload.issuedAt > oneYear) {
      return null
    }

    return payload
  } catch (error) {
    console.error("QR token verification failed:", error)
    return null
  }
}

/**
 * Generate a simple hash for offline validation
 */
export function generateOfflineHash(qrToken: string): string {
  return crypto
    .createHash("sha256")
    .update(qrToken + QR_SECRET)
    .digest("hex")
}

// QR code generation and validation utilities
import QRCode from "qrcode"
import crypto from "crypto"

interface QRCodeData {
  ticketId: string
  ticketNumber: string
  eventId: string
  userId: string
  timestamp: number
}

/**
 * Generate a secure QR code data string
 */
export function generateQRData(ticketId: string, ticketNumber: string, eventId: string, userId: string): string {
  const data: QRCodeData = {
    ticketId,
    ticketNumber,
    eventId,
    userId,
    timestamp: Date.now(),
  }

  const jsonData = JSON.stringify(data)
  const signature = generateSignature(jsonData)

  return `${Buffer.from(jsonData).toString("base64")}.${signature}`
}

/**
 * Generate signature for QR data
 */
function generateSignature(data: string): string {
  const secret = process.env.QR_SECRET || "default-secret-change-in-production"
  return crypto.createHmac("sha256", secret).update(data).digest("hex")
}

/**
 * Verify QR code data signature
 */
export function verifyQRData(qrData: string): QRCodeData | null {
  try {
    const [encodedData, signature] = qrData.split(".")

    if (!encodedData || !signature) {
      return null
    }

    const jsonData = Buffer.from(encodedData, "base64").toString("utf-8")
    const expectedSignature = generateSignature(jsonData)

    if (signature !== expectedSignature) {
      return null
    }

    const data: QRCodeData = JSON.parse(jsonData)

    // Verify timestamp is not too old (24 hours)
    const maxAge = 24 * 60 * 60 * 1000
    if (Date.now() - data.timestamp > maxAge) {
      return null
    }

    return data
  } catch (error) {
    return null
  }
}

/**
 * Generate QR code image as data URL
 */
export async function generateQRCodeImage(data: string): Promise<string> {
  try {
    return await QRCode.toDataURL(data, {
      errorCorrectionLevel: "H",
      type: "image/png",
      width: 300,
      margin: 2,
    })
  } catch (error) {
    throw new Error("Failed to generate QR code")
  }
}

/**
 * Generate QR code as SVG string
 */
export async function generateQRCodeSVG(data: string): Promise<string> {
  try {
    return await QRCode.toString(data, {
      errorCorrectionLevel: "H",
      type: "svg",
      width: 300,
      margin: 2,
    })
  } catch (error) {
    throw new Error("Failed to generate QR code")
  }
}

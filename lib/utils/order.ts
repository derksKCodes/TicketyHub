// Order utility functions
import crypto from "crypto"

export function generateOrderNumber(): string {
  const timestamp = Date.now().toString(36).toUpperCase()
  const random = crypto.randomBytes(4).toString("hex").toUpperCase()
  return `ORD-${timestamp}-${random}`
}

export function calculateOrderTotal(items: { price: number; quantity: number }[]): number {
  return items.reduce((sum, item) => sum + item.price * item.quantity, 0)
}

export function calculatePlatformFee(subtotal: number, feePercentage = 2.5): number {
  return Number((subtotal * (feePercentage / 100)).toFixed(2))
}

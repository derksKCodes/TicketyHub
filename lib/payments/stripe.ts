// Stripe payment integration
import Stripe from "stripe"

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || "", {
  apiVersion: "2024-12-18.acacia",
})

export interface CreatePaymentIntentParams {
  amount: number
  currency: string
  orderId: string
  customerEmail: string
  metadata?: Record<string, string>
}

export async function createStripePaymentIntent(params: CreatePaymentIntentParams) {
  const { amount, currency, orderId, customerEmail, metadata } = params

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert to cents
    currency: currency.toLowerCase(),
    metadata: {
      orderId,
      ...metadata,
    },
    receipt_email: customerEmail,
    automatic_payment_methods: {
      enabled: true,
    },
  })

  return paymentIntent
}

export async function retrieveStripePaymentIntent(paymentIntentId: string) {
  return await stripe.paymentIntents.retrieve(paymentIntentId)
}

export async function createStripeRefund(paymentIntentId: string, amount?: number) {
  return await stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amount ? Math.round(amount * 100) : undefined,
  })
}

export { stripe }

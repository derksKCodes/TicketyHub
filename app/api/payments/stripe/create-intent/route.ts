// Create Stripe payment intent
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { createStripePaymentIntent } from "@/lib/payments/stripe"

export async function POST(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const { orderId } = body

    // Get order
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        user: {
          select: {
            email: true,
          },
        },
      },
    })

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    // Check ownership
    if (order.userId !== sessionOrResponse.userId) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    if (order.status !== "PENDING") {
      return NextResponse.json({ error: "Order already processed" }, { status: 400 })
    }

    // Create payment intent
    const paymentIntent = await createStripePaymentIntent({
      amount: order.total,
      currency: order.currency,
      orderId: order.id,
      customerEmail: order.user.email,
      metadata: {
        orderNumber: order.orderNumber,
      },
    })

    return NextResponse.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
    })
  } catch (error) {
    console.error("Create payment intent error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

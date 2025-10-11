// Create PayPal order
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { paypalClient } from "@/lib/payments/paypal"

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

    // Create PayPal order
    const paypalOrder = await paypalClient.createOrder(order.total, order.currency, order.id)

    if (paypalOrder.id) {
      // Store PayPal order ID
      await db.order.update({
        where: { id: orderId },
        data: {
          paymentIntentId: paypalOrder.id,
        },
      })

      return NextResponse.json({
        paypalOrderId: paypalOrder.id,
      })
    } else {
      return NextResponse.json({ error: "Failed to create PayPal order" }, { status: 400 })
    }
  } catch (error) {
    console.error("Create PayPal order error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

// Capture PayPal payment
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
    const { orderId, paypalOrderId } = body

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

    // Capture payment
    const captureResult = await paypalClient.captureOrder(paypalOrderId)

    if (captureResult.status === "COMPLETED") {
      // Confirm order and generate tickets
      const confirmResponse = await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/orders/${orderId}/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Cookie: request.headers.get("cookie") || "",
        },
        body: JSON.stringify({
          paymentIntentId: paypalOrderId,
          paymentProvider: "PAYPAL",
        }),
      })

      const confirmData = await confirmResponse.json()

      return NextResponse.json({
        success: true,
        order: confirmData.order,
        tickets: confirmData.tickets,
      })
    } else {
      return NextResponse.json({ error: "Payment capture failed" }, { status: 400 })
    }
  } catch (error) {
    console.error("Capture PayPal payment error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

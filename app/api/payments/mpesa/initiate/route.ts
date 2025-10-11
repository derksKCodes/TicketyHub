// Initiate M-Pesa STK Push
import { type NextRequest, NextResponse } from "next/server"
import { requireAuth } from "@/lib/auth/middleware"
import { db } from "@/lib/db"
import { mpesaClient } from "@/lib/payments/mpesa"

export async function POST(request: NextRequest) {
  const sessionOrResponse = await requireAuth(request)

  if (sessionOrResponse instanceof NextResponse) {
    return sessionOrResponse
  }

  try {
    const body = await request.json()
    const { orderId, phoneNumber } = body

    if (!phoneNumber) {
      return NextResponse.json({ error: "Phone number is required" }, { status: 400 })
    }

    // Get order
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: {
        event: {
          select: {
            title: true,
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

    // Initiate STK Push
    const result = await mpesaClient.initiateSTKPush({
      phoneNumber,
      amount: order.total,
      accountReference: order.orderNumber,
      transactionDesc: `Payment for ${order.event.title}`,
    })

    if (result.ResponseCode === "0") {
      // Store checkout request ID for later verification
      await db.order.update({
        where: { id: orderId },
        data: {
          paymentIntentId: result.CheckoutRequestID,
        },
      })

      return NextResponse.json({
        success: true,
        checkoutRequestId: result.CheckoutRequestID,
        message: result.CustomerMessage,
      })
    } else {
      return NextResponse.json(
        {
          error: result.errorMessage || "Failed to initiate payment",
        },
        { status: 400 },
      )
    }
  } catch (error) {
    console.error("M-Pesa initiate error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

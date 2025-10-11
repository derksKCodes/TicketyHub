// M-Pesa payment callback
import { type NextRequest, NextResponse } from "next/server"
import { db } from "@/lib/db"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const { Body } = body
    const { stkCallback } = Body

    const checkoutRequestId = stkCallback.CheckoutRequestID
    const resultCode = stkCallback.ResultCode

    // Find order by checkout request ID
    const order = await db.order.findFirst({
      where: {
        paymentIntentId: checkoutRequestId,
      },
    })

    if (!order) {
      console.error("Order not found for checkout request:", checkoutRequestId)
      return NextResponse.json({ error: "Order not found" }, { status: 404 })
    }

    if (resultCode === 0) {
      // Payment successful
      const callbackMetadata = stkCallback.CallbackMetadata?.Item || []
      const mpesaReceiptNumber = callbackMetadata.find((item: any) => item.Name === "MpesaReceiptNumber")?.Value

      // Confirm order and generate tickets
      await fetch(`${process.env.NEXT_PUBLIC_APP_URL}/api/orders/${order.id}/confirm`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          paymentIntentId: mpesaReceiptNumber || checkoutRequestId,
          paymentProvider: "MPESA",
        }),
      })
    } else {
      // Payment failed
      await db.order.update({
        where: { id: order.id },
        data: {
          status: "FAILED",
        },
      })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("M-Pesa callback error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

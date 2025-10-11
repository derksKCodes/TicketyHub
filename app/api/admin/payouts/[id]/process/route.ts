import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"
import { processMpesaPayout } from "@/lib/utils/payout"

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get payout details
    const [payout] = await query(
      `SELECT p.*, o.payout_details, u.phone_number
       FROM payouts p
       JOIN owners o ON p.owner_id = o.id
       JOIN users u ON o.user_id = u.id
       WHERE p.id = $1`,
      [params.id],
    )

    if (!payout) {
      return NextResponse.json({ error: "Payout not found" }, { status: 404 })
    }

    if (payout.payout_status !== "pending") {
      return NextResponse.json({ error: "Payout already processed" }, { status: 400 })
    }

    // Process payout via M-Pesa (or other provider)
    const payoutDetails = JSON.parse(payout.payout_details || "{}")
    const phoneNumber = payoutDetails.mpesa_phone || payout.phone_number

    if (!phoneNumber) {
      return NextResponse.json({ error: "No phone number for payout" }, { status: 400 })
    }

    // Process M-Pesa payout
    const result = await processMpesaPayout(payout, phoneNumber, {
      initiatorName: process.env.MPESA_INITIATOR_NAME,
      securityCredential: process.env.MPESA_SECURITY_CREDENTIAL,
      shortcode: process.env.MPESA_SHORTCODE,
    })

    if (result.success) {
      // Update payout status
      await query(
        `UPDATE payouts 
         SET payout_status = $1, 
             payout_date = NOW(), 
             provider_payout_id = $2,
             updated_at = NOW()
         WHERE id = $3`,
        ["completed", result.transactionId, params.id],
      )

      // Log the action
      await query(
        `INSERT INTO audit_logs (entity_type, entity_id, action, performed_by, metadata)
         VALUES ($1, $2, $3, $4, $5)`,
        ["payout", params.id, "process", session.userId, JSON.stringify(result)],
      )

      return NextResponse.json({ success: true, payout })
    } else {
      return NextResponse.json({ error: "Payout processing failed" }, { status: 500 })
    }
  } catch (error) {
    console.error("Error processing payout:", error)
    return NextResponse.json({ error: "Failed to process payout" }, { status: 500 })
  }
}

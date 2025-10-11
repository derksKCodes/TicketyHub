import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get owner record
    const [owner] = await query("SELECT * FROM owners WHERE user_id = $1", [session.userId])

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 })
    }

    // Get all payouts for this owner
    const payouts = await query(
      `SELECT * FROM payouts 
       WHERE owner_id = $1 
       ORDER BY created_at DESC`,
      [owner.id],
    )

    return NextResponse.json({ payouts })
  } catch (error) {
    console.error("Error fetching payouts:", error)
    return NextResponse.json({ error: "Failed to fetch payouts" }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { period_start, period_end } = body

    // Get owner record
    const [owner] = await query("SELECT * FROM owners WHERE user_id = $1", [session.userId])

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 })
    }

    // Check if payout already exists for this period
    const [existingPayout] = await query(
      `SELECT * FROM payouts 
       WHERE owner_id = $1 
       AND period_start = $2 
       AND period_end = $3`,
      [owner.id, period_start, period_end],
    )

    if (existingPayout) {
      return NextResponse.json({ error: "Payout already requested for this period" }, { status: 400 })
    }

    // Calculate payout
    const { calculateOwnerPayout, createPayout } = await import("@/lib/utils/payout")
    const calculation = await calculateOwnerPayout(owner.id, new Date(period_start), new Date(period_end))

    if (calculation.netAmount <= 0) {
      return NextResponse.json({ error: "No earnings for this period" }, { status: 400 })
    }

    // Create payout request
    const payout = await createPayout(calculation)

    return NextResponse.json({ payout })
  } catch (error) {
    console.error("Error creating payout:", error)
    return NextResponse.json({ error: "Failed to create payout" }, { status: 500 })
  }
}

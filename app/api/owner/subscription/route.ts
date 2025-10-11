import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get owner with subscription details
    const [owner] = await query(
      `SELECT o.*, sp.name as plan_name, sp.monthly_fee, sp.features, sp.commission_rate
       FROM owners o
       LEFT JOIN subscription_plans sp ON o.subscription_tier = sp.id
       WHERE o.user_id = $1`,
      [session.userId],
    )

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 })
    }

    // Get available plans
    const plans = await query("SELECT * FROM subscription_plans ORDER BY monthly_fee ASC")

    return NextResponse.json({
      currentSubscription: owner,
      availablePlans: plans,
    })
  } catch (error) {
    console.error("Error fetching subscription:", error)
    return NextResponse.json({ error: "Failed to fetch subscription" }, { status: 500 })
  }
}

export async function PATCH(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "owner") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { plan_id } = body

    // Get owner record
    const [owner] = await query("SELECT * FROM owners WHERE user_id = $1", [session.userId])

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 })
    }

    // Verify plan exists
    const [plan] = await query("SELECT * FROM subscription_plans WHERE id = $1", [plan_id])

    if (!plan) {
      return NextResponse.json({ error: "Invalid plan" }, { status: 400 })
    }

    // Update subscription
    const [updatedOwner] = await query(
      `UPDATE owners 
       SET subscription_tier = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      [plan_id, owner.id],
    )

    // Log the change
    await query(
      `INSERT INTO audit_logs (entity_type, entity_id, action, performed_by, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      ["owner", owner.id, "subscription_change", session.userId, JSON.stringify({ new_plan: plan_id })],
    )

    return NextResponse.json({ owner: updatedOwner })
  } catch (error) {
    console.error("Error updating subscription:", error)
    return NextResponse.json({ error: "Failed to update subscription" }, { status: 500 })
  }
}

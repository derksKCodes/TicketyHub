import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const body = await req.json()
    const { status, subscription_tier } = body

    const updates: string[] = []
    const values: any[] = []
    let paramCount = 1

    if (status) {
      updates.push(`status = $${paramCount++}`)
      values.push(status)
    }

    if (subscription_tier) {
      updates.push(`subscription_tier = $${paramCount++}`)
      values.push(subscription_tier)
    }

    if (updates.length === 0) {
      return NextResponse.json({ error: "No updates provided" }, { status: 400 })
    }

    updates.push(`updated_at = NOW()`)
    values.push(params.id)

    const sql = `UPDATE owners SET ${updates.join(", ")} WHERE id = $${paramCount} RETURNING *`

    const [owner] = await query(sql, values)

    if (!owner) {
      return NextResponse.json({ error: "Owner not found" }, { status: 404 })
    }

    // Log the action
    await query(
      `INSERT INTO audit_logs (entity_type, entity_id, action, performed_by, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      ["owner", params.id, "update", session.userId, JSON.stringify(body)],
    )

    return NextResponse.json({ owner })
  } catch (error) {
    console.error("Error updating owner:", error)
    return NextResponse.json({ error: "Failed to update owner" }, { status: 500 })
  }
}

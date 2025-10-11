import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const { searchParams } = new URL(req.url)
    const from = searchParams.get("from")
    const to = searchParams.get("to")

    let sql = `
      SELECT 
        DATE(t.created_at) as date,
        COUNT(t.id) as ticket_count,
        SUM(t.purchase_amount) as gross_revenue,
        SUM(p.platform_fee) as platform_fees,
        SUM(p.provider_fee) as provider_fees,
        SUM(t.purchase_amount - COALESCE(p.platform_fee, 0) - COALESCE(p.provider_fee, 0)) as net_revenue
      FROM tickets t
      LEFT JOIN payments p ON t.id = p.ticket_id
      WHERE t.purchase_status = 'paid'
    `

    const params: any[] = []
    let paramCount = 1

    if (from) {
      sql += ` AND t.created_at >= $${paramCount++}`
      params.push(from)
    }

    if (to) {
      sql += ` AND t.created_at <= $${paramCount++}`
      params.push(to)
    }

    sql += " GROUP BY DATE(t.created_at) ORDER BY date DESC"

    const revenue = await query(sql, params)

    return NextResponse.json({ revenue })
  } catch (error) {
    console.error("Error fetching revenue report:", error)
    return NextResponse.json({ error: "Failed to fetch revenue report" }, { status: 500 })
  }
}

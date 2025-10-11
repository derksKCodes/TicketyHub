import { type NextRequest, NextResponse } from "next/server"
import { getSession } from "@/lib/auth/session"
import { query } from "@/lib/db"

export async function GET(req: NextRequest) {
  const session = await getSession()

  if (!session || session.role !== "admin") {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    // Get overall statistics
    const [usersResult] = await query("SELECT COUNT(*) as total FROM users WHERE role = $1", ["user"])

    const [ownersResult] = await query("SELECT COUNT(*) as total FROM owners")

    const [eventsResult] = await query("SELECT COUNT(*) as total FROM events WHERE status = $1", ["published"])

    const [ticketsResult] = await query(
      "SELECT COUNT(*) as total, SUM(purchase_amount) as revenue FROM tickets WHERE purchase_status = $1",
      ["paid"],
    )

    const [recentEventsResult] = await query(
      `SELECT e.*, o.business_name, u.name as owner_name,
        (SELECT COUNT(*) FROM tickets WHERE event_id = e.id AND purchase_status = 'paid') as tickets_sold
       FROM events e
       JOIN owners o ON e.owner_id = o.id
       JOIN users u ON o.user_id = u.id
       ORDER BY e.created_at DESC
       LIMIT 10`,
    )

    const [topEventsResult] = await query(
      `SELECT e.*, o.business_name,
        COUNT(t.id) as tickets_sold,
        SUM(t.purchase_amount) as revenue
       FROM events e
       JOIN owners o ON e.owner_id = o.id
       LEFT JOIN tickets t ON e.id = t.event_id AND t.purchase_status = 'paid'
       WHERE e.status = 'published'
       GROUP BY e.id, o.business_name
       ORDER BY tickets_sold DESC
       LIMIT 10`,
    )

    const [revenueByMonthResult] = await query(
      `SELECT 
        DATE_TRUNC('month', created_at) as month,
        SUM(purchase_amount) as revenue,
        COUNT(*) as ticket_count
       FROM tickets
       WHERE purchase_status = 'paid'
       AND created_at >= NOW() - INTERVAL '12 months'
       GROUP BY month
       ORDER BY month DESC`,
    )

    return NextResponse.json({
      stats: {
        totalUsers: Number.parseInt(usersResult.total),
        totalOwners: Number.parseInt(ownersResult.total),
        activeEvents: Number.parseInt(eventsResult.total),
        totalTicketsSold: Number.parseInt(ticketsResult.total || 0),
        totalRevenue: Number.parseFloat(ticketsResult.revenue || 0),
      },
      recentEvents: recentEventsResult,
      topEvents: topEventsResult,
      revenueByMonth: revenueByMonthResult,
    })
  } catch (error) {
    console.error("Error fetching admin stats:", error)
    return NextResponse.json({ error: "Failed to fetch statistics" }, { status: 500 })
  }
}

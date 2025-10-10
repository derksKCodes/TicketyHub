// Database connection and utilities
import { PrismaClient } from "@prisma/client"

declare global {
  var prisma: PrismaClient | undefined
}

export const db =
  globalThis.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["query", "error", "warn"] : ["error"],
  })

if (process.env.NODE_ENV !== "production") {
  globalThis.prisma = db
}

export async function query<T = any>(sql: string, params?: any[]): Promise<T[]> {
  try {
    const result = await db.$queryRawUnsafe<T[]>(sql, ...(params || []))
    return result
  } catch (error) {
    console.error("Database query failed:", error)
    throw error
  }
}

// Database utility functions
export async function checkDatabaseConnection(): Promise<boolean> {
  try {
    await db.$queryRaw`SELECT 1`
    return true
  } catch (error) {
    console.error("Database connection failed:", error)
    return false
  }
}

export async function closeDatabaseConnection(): Promise<void> {
  await db.$disconnect()
}

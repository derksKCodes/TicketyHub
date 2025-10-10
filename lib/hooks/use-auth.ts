// Client-side authentication hook
"use client"

import useSWR from "swr"

interface User {
  id: string
  email: string
  name: string
  phoneNumber?: string
  role: string
  emailVerified: boolean
  phoneVerified: boolean
  owner?: {
    id: string
    businessName: string
    subscriptionTier: string
    isApproved: boolean
  }
}

interface AuthState {
  user: User | null
  isLoading: boolean
  error: any
  isAuthenticated: boolean
  isAdmin: boolean
  isOwner: boolean
  isUser: boolean
}

const fetcher = async (url: string) => {
  const res = await fetch(url)
  if (!res.ok) {
    if (res.status === 401) {
      return null
    }
    throw new Error("Failed to fetch user")
  }
  const data = await res.json()
  return data.user
}

export function useAuth(): AuthState {
  const { data: user, error, isLoading } = useSWR<User | null>("/api/auth/me", fetcher)

  return {
    user: user ?? null,
    isLoading,
    error,
    isAuthenticated: !!user,
    isAdmin: user?.role === "ADMIN",
    isOwner: user?.role === "OWNER",
    isUser: user?.role === "USER",
  }
}

export async function login(email: string, password: string) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  })

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.error || "Login failed")
  }

  return data
}

export async function signup(data: {
  email: string
  password: string
  name: string
  phoneNumber?: string
  role?: string
}) {
  const res = await fetch("/api/auth/signup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  })

  const result = await res.json()

  if (!res.ok) {
    throw new Error(result.error || "Signup failed")
  }

  return result
}

export async function logout() {
  const res = await fetch("/api/auth/logout", {
    method: "POST",
  })

  if (!res.ok) {
    throw new Error("Logout failed")
  }

  window.location.href = "/login"
}

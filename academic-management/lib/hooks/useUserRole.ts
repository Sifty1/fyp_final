"use client"

import { useEffect, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"

export function useUserRole() {
  const [role, setRole] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const getRole = async () => {
      try {
        // First, try to get from localStorage (works offline)
        const storedRole = localStorage.getItem("user_role")
        if (storedRole) {
          setRole(storedRole)
          setLoading(false)
          // Still try to fetch fresh data if online
          if (navigator.onLine) {
            // Continue to fetch from Supabase
          } else {
            return // Use stored role when offline
          }
        }

        // If online, try to get from Supabase and store it
        if (navigator.onLine) {
          const supabase = createBrowserClient(
            process.env.NEXT_PUBLIC_SUPABASE_URL!,
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          )
          try {
            const {
              data: { user },
            } = await supabase.auth.getUser()
            if (user) {
              const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single()
              const userRole = profile?.role || null
              if (userRole) {
                // Store in localStorage for offline use (generic key for all roles)
                localStorage.setItem("user_role", userRole)
                // Also store role-specific keys for backward compatibility
                if (userRole === "student") {
                  localStorage.setItem("student_role", userRole)
                } else if (userRole === "teacher") {
                  localStorage.setItem("teacher_role", userRole)
                }
                setRole(userRole)
              }
            }
          } catch (supabaseError) {
            console.error("Error fetching role from Supabase:", supabaseError)
            // Use stored role if available
            const fallbackRole = localStorage.getItem("user_role") || 
                                 localStorage.getItem("student_role") || 
                                 localStorage.getItem("teacher_role")
            if (fallbackRole) {
              setRole(fallbackRole)
            }
          }
        } else if (!storedRole) {
          // Offline and no stored role - try to get from localStorage user ID
          const storedUserId = localStorage.getItem("student_user_id") || 
                               localStorage.getItem("teacher_user_id")
          if (storedUserId) {
            // Try to infer role from stored user ID keys
            if (localStorage.getItem("student_user_id")) {
              setRole("student")
            } else if (localStorage.getItem("teacher_user_id")) {
              setRole("teacher")
            }
          }
        }
      } catch (error) {
        console.error("Error fetching user role:", error)
        // If error, try to use stored role
        const storedRole = localStorage.getItem("user_role") || 
                          localStorage.getItem("student_role") || 
                          localStorage.getItem("teacher_role")
        if (storedRole) {
          setRole(storedRole)
        }
      } finally {
        setLoading(false)
      }
    }
    getRole()
  }, [])

  return { role, loading }
}

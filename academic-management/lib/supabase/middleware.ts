import { createServerClient } from "@supabase/ssr"
import { NextResponse, type NextRequest } from "next/server"

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  })

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          supabaseResponse = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) => supabaseResponse.cookies.set(name, value, options))
        },
      },
    },
  )

  const isLoginPage = request.nextUrl.pathname === "/login"
  const pathname = request.nextUrl.pathname

  // Check for auth cookies (sb-* cookies from Supabase)
  const authCookies = request.cookies.getAll().filter(cookie => 
    cookie.name.startsWith('sb-') || 
    cookie.name.includes('auth-token') ||
    cookie.name.includes('supabase')
  )
  const hasAuthCookies = authCookies.length > 0

  let user = null
  let isOffline = false

  try {
    const {
      data: { user: authUser },
      error,
    } = await supabase.auth.getUser()
    
    // If there's an error and we have auth cookies, assume offline scenario
    if (error && hasAuthCookies) {
      console.log("[v0] Offline detected or network error, allowing access with existing cookies")
      isOffline = true
      // Don't redirect - allow access based on existing cookies
      // The client-side code will handle offline mode
    } else {
      user = authUser
    }
  } catch (error) {
    // Network error or offline - if we have auth cookies, allow access
    if (hasAuthCookies) {
      console.log("[v0] Network error detected, allowing access with existing cookies")
      isOffline = true
      // Allow access - client will handle offline mode
    }
  }

  // Only redirect to login if there's no user AND no auth cookies
  if (!user && !hasAuthCookies && !isLoginPage) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    console.log("[v0] Redirecting unauthenticated user to /login")
    return NextResponse.redirect(url)
  }

  // If offline but has cookies, allow access to student routes
  if (isOffline && hasAuthCookies && pathname.startsWith("/student")) {
    console.log("[v0] Offline mode - allowing access to student routes")
    return supabaseResponse
  }

  // If offline but has cookies, allow access (let client handle offline mode)
  if (isOffline && hasAuthCookies) {
    console.log("[v0] Offline mode - allowing access with existing cookies")
    return supabaseResponse
  }

  if (user) {
    const { data: profile, error } = await supabase.from("profiles").select("role").eq("id", user.id).single()

    console.log("[v0] User authenticated:", user.id)
    console.log("[v0] Profile data:", profile)
    console.log("[v0] Profile error:", error)

    const role = profile?.role

    if (role && !isLoginPage) {
      // Allow access only to routes matching user role
      if (pathname.startsWith("/admin") && role !== "admin") {
        console.log("[v0] User role mismatch, redirecting to dashboard")
        return NextResponse.redirect(new URL(`/${role}/dashboard`, request.url))
      }
      if (pathname.startsWith("/teacher") && role !== "teacher") {
        console.log("[v0] User role mismatch, redirecting to dashboard")
        return NextResponse.redirect(new URL(`/${role}/dashboard`, request.url))
      }
      if (pathname.startsWith("/student") && role !== "student") {
        console.log("[v0] User role mismatch, redirecting to dashboard")
        return NextResponse.redirect(new URL(`/${role}/dashboard`, request.url))
      }
    }

    if (!profile && !isLoginPage) {
      console.log("[v0] No profile found for authenticated user")
      // Let the app page handle redirect
      return supabaseResponse
    }

    if (isLoginPage) {
      return supabaseResponse
    }
  }

  return supabaseResponse
}

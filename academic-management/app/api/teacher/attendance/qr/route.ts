import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    
    // Get date from request body, default to today if not provided
    const body = await request.json().catch(() => ({}));
    const requestedDate = body.date || new Date().toISOString().split("T")[0];
    
    // Validate date format (YYYY-MM-DD)
    const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
    if (!dateRegex.test(requestedDate)) {
      return NextResponse.json(
        { error: "Invalid date format. Please use YYYY-MM-DD format." },
        { status: 400 }
      );
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is a teacher
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const sessionId = uuidv4();
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes from now

    const { error } = await supabase.from("attendance_sessions").insert({
      teacher_id: user.id,
      session_id: sessionId,
      date: requestedDate,
      expires_at: expiresAt.toISOString(),
    });

    if (error) {
      console.error("Error creating attendance session:", error);
      return NextResponse.json(
        { error: error.message?.trim() || "Failed to create attendance session. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json({ sessionId }, { status: 201 });
  } catch (error) {
    console.error("Error in QR generation:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while generating QR code";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

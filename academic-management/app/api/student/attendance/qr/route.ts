import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { session_id } = await request.json();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "student") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Validate input
    if (!session_id) {
      return NextResponse.json(
        { error: "Session ID is required" },
        { status: 400 }
      );
    }

    // Get attendance session
    const { data: session, error: sessionError } = await supabase
      .from("attendance_sessions")
      .select("*")
      .eq("session_id", session_id)
      .single();

    if (sessionError || !session) {
      return NextResponse.json(
        { error: "Invalid or expired session" },
        { status: 400 }
      );
    }

    // Check if session is expired
    if (new Date(session.expires_at) < new Date()) {
      return NextResponse.json(
        { error: "Session has expired. Please ask your teacher to generate a new QR code." },
        { status: 400 }
      );
    }

    // Check if student has already marked attendance for this date
    const { data: existingAttendance } = await supabase
      .from("attendance")
      .select("id")
      .eq("student_id", user.id)
      .eq("teacher_id", session.teacher_id)
      .eq("date", session.date)
      .single();

    if (existingAttendance) {
      return NextResponse.json(
        { error: "You have already marked attendance for this date" },
        { status: 400 }
      );
    }

    // Insert attendance record
    const { data: attendance, error: insertError } = await supabase
      .from("attendance")
      .insert({
        student_id: user.id,
        teacher_id: session.teacher_id,
        date: session.date,
        status: "present",
        method: "qr",
      })
      .select()
      .single();

    if (insertError) {
      return NextResponse.json(
        { error: insertError.message?.trim() || "Failed to mark attendance. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        attendance,
        message: "Attendance marked successfully!",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Error marking attendance:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while marking attendance";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

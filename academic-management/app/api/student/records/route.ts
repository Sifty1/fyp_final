import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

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

    // Get attendance with teacher info
    const { data: attendance, error: attendanceError } = await supabase
      .from("attendance")
      .select(
        `
        *,
        profiles:teacher_id(
          id,
          full_name,
          email
        )
      `
      )
      .eq("student_id", user.id)
      .order("date", { ascending: false });

    // Get quiz attempts with quiz details
    const { data: quizzes, error: quizzesError } = await supabase
      .from("student_quizzes")
      .select(
        `
        *,
        quizzes(
          id,
          title,
          teacher_id,
          profiles:teacher_id(
            id,
            full_name,
            email
          )
        )
      `
      )
      .eq("student_id", user.id)
      .order("attempted_at", { ascending: false });

    if (attendanceError) {
      console.error("Error fetching attendance:", attendanceError);
    }

    if (quizzesError) {
      console.error("Error fetching quizzes:", quizzesError);
    }

    return NextResponse.json({
      attendance: attendance || [],
      quizzes: quizzes || [],
    });
  } catch (error) {
    console.error("Error fetching records:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while fetching records";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

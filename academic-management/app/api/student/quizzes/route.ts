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
      .select("role, added_by")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "student") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get quizzes from this student's teacher
    const teacherId = profile.added_by;

    if (!teacherId) {
      return NextResponse.json({ quizzes: [] });
    }

    // Get quizzes with teacher info
    const { data: quizzes, error } = await supabase
      .from("quizzes")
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
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: error.message?.trim() || "Failed to fetch quizzes. Please try again." },
        { status: 400 }
      );
    }

    // Get student's quiz attempts to show status
    const { data: attempts } = await supabase
      .from("student_quizzes")
      .select("quiz_id, score, attempted_at")
      .eq("student_id", user.id);

    // Create a map of quiz attempts
    const attemptsMap = new Map(
      (attempts || []).map((a: any) => [a.quiz_id, a])
    );

    // Add attempt info to each quiz
    const quizzesWithStatus = (quizzes || []).map((quiz: any) => {
      const attempt = attemptsMap.get(quiz.id);
      return {
        ...quiz,
        attempted: !!attempt,
        score: attempt?.score || null,
        attempted_at: attempt?.attempted_at || null,
      };
    });

    return NextResponse.json({ quizzes: quizzesWithStatus });
  } catch (error) {
    console.error("Error fetching quizzes:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while fetching quizzes";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}


import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { quiz_id, answers, score } = await request.json();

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

    // Check if student has already attempted this quiz
    const { data: existingAttempt } = await supabase
      .from("student_quizzes")
      .select("id")
      .eq("student_id", user.id)
      .eq("quiz_id", quiz_id)
      .single();

    if (existingAttempt) {
      return NextResponse.json(
        { error: "You have already attempted this quiz" },
        { status: 400 }
      );
    }

    // Validate input
    if (!quiz_id || !answers || score === undefined) {
      return NextResponse.json(
        { error: "Quiz ID, answers, and score are required" },
        { status: 400 }
      );
    }

    // Insert quiz attempt
    const { data: quizAttempt, error } = await supabase
      .from("student_quizzes")
      .insert({
        student_id: user.id,
        quiz_id,
        answers,
        score: Number(score),
        attempted_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { 
          error: error.message?.trim() || "Failed to submit quiz. Please try again." 
        },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true, attempt: quizAttempt }, { status: 201 });
  } catch (error) {
    console.error("Error submitting quiz:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while submitting the quiz";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

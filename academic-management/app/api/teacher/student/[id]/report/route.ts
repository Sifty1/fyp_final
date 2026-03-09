import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const supabase = await createClient();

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

    // Await params before accessing params.id
    const { id: studentId } = await params;

    // Fetch student profile
    const { data: student, error: studentError } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", studentId)
      .eq("added_by", user.id)
      .single();

    if (studentError || !student) {
      return NextResponse.json(
        { error: "Student not found or access denied" },
        { status: 404 }
      );
    }

    // Verify student belongs to this teacher
    if (student.added_by !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch attendance records
    const { data: attendance, error: attendanceError } = await supabase
      .from("attendance")
      .select("*")
      .eq("student_id", studentId)
      .eq("teacher_id", user.id)
      .order("date", { ascending: false });

    // Fetch quiz attempts
    const { data: quizzes, error: quizzesError } = await supabase
      .from("student_quizzes")
      .select(
        `
        *,
        quizzes(
          id,
          title,
          teacher_id
        )
      `
      )
      .eq("student_id", studentId);

    // Filter quizzes that belong to this teacher
    const teacherQuizzes =
      quizzes?.filter((sq: any) => sq.quizzes?.teacher_id === user.id) || [];

    // Get teacher profile for name
    const { data: teacherProfile } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .single();

    if (attendanceError) {
      console.error("Error fetching attendance:", attendanceError);
    }

    if (quizzesError) {
      console.error("Error fetching quizzes:", quizzesError);
    }

    return NextResponse.json({
      student,
      attendance: attendance || [],
      quizzes: teacherQuizzes,
      teacherName: teacherProfile?.full_name || "Teacher",
    });
  } catch (error) {
    console.error("Error in report route:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

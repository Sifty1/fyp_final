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

    // Get student's teacher (who added them)
    const { data: studentProfile } = await supabase
      .from("profiles")
      .select("added_by")
      .eq("id", user.id)
      .single();

    const teacherId = studentProfile?.added_by;

    // Get lessons count (from this student's teacher)
    const { count: lessonsCount } = await supabase
      .from("lessons")
      .select("*", { count: "exact", head: true })
      .eq("teacher_id", teacherId || "");

    // Get quizzes count (from this student's teacher)
    const { count: quizzesCount } = await supabase
      .from("quizzes")
      .select("*", { count: "exact", head: true })
      .eq("teacher_id", teacherId || "");

    // Get attendance data
    const { data: attendance } = await supabase
      .from("attendance")
      .select("date, status")
      .eq("student_id", user.id)
      .order("date", { ascending: false });

    let attendanceRate = 0;
    const attendanceStats = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    if (attendance && attendance.length > 0) {
      attendanceStats.present =
        attendance.filter((a) => a.status === "present").length || 0;
      attendanceStats.absent =
        attendance.filter((a) => a.status === "absent").length || 0;
      attendanceStats.late =
        attendance.filter((a) => a.status === "late").length || 0;
      attendanceStats.excused =
        attendance.filter((a) => a.status === "excused").length || 0;

      const total = attendance.length;
      const present = attendanceStats.present;
      attendanceRate = total > 0 ? (present / total) * 100 : 0;
    }

    // Get quiz performance data
    const { data: studentQuizzes } = await supabase
      .from("student_quizzes")
      .select("score, attempted_at")
      .eq("student_id", user.id);

    let averageScore = 0;
    let totalQuizAttempts = 0;

    if (studentQuizzes && studentQuizzes.length > 0) {
      const scores = studentQuizzes
        .map((q) => Number(q.score) || 0)
        .filter((s) => s > 0);
      const totalScore = scores.reduce((sum, score) => sum + score, 0);

      averageScore = scores.length > 0 ? totalScore / scores.length : 0;
      totalQuizAttempts = studentQuizzes.length;
    }

    // Get attendance trend for last 7 days
    const attendanceTrendData: Array<{
      date: string;
      present: number;
      absent: number;
      late: number;
    }> = [];
    const today = new Date();

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const dayAttendance = attendance?.filter((a) => a.date === dateStr) || [];

      attendanceTrendData.push({
        date: dateStr,
        present: dayAttendance.filter((a) => a.status === "present").length,
        absent: dayAttendance.filter((a) => a.status === "absent").length,
        late: dayAttendance.filter((a) => a.status === "late").length,
      });
    }

    // Get quiz performance trend for last 7 days
    const quizPerformanceTrend: Array<{
      date: string;
      averageScore: number;
      totalAttempts: number;
    }> = [];

    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const dayQuizzes =
        studentQuizzes?.filter(
          (q) =>
            q.attempted_at &&
            q.attempted_at.startsWith(dateStr)
        ) || [];

      const scores = dayQuizzes
        .map((q) => Number(q.score) || 0)
        .filter((s) => s > 0);
      const avgScore =
        scores.length > 0
          ? scores.reduce((sum, score) => sum + score, 0) / scores.length
          : 0;

      quizPerformanceTrend.push({
        date: dateStr,
        averageScore: Math.round(avgScore * 10) / 10,
        totalAttempts: dayQuizzes.length,
      });
    }

    // Get recent quiz attempts (last 5)
    const { data: recentQuizzes } = await supabase
      .from("student_quizzes")
      .select(
        `
        *,
        quizzes(
          id,
          title
        )
      `
      )
      .eq("student_id", user.id)
      .order("attempted_at", { ascending: false })
      .limit(5);

    // Get recent lessons viewed (we can track this later, for now just get available)
    const { data: availableLessons } = await supabase
      .from("lessons")
      .select("id, title, created_at")
      .eq("teacher_id", teacherId || "")
      .order("created_at", { ascending: false })
      .limit(5);

    return NextResponse.json({
      analytics: {
        lessonsCount: lessonsCount || 0,
        quizzesCount: quizzesCount || 0,
        attendanceRate: Math.round(attendanceRate * 100) / 100,
        averageScore: Math.round(averageScore * 100) / 100,
        totalQuizAttempts,
        attendanceStats,
        attendanceTrend: attendanceTrendData,
        quizPerformanceTrend,
        recentQuizzes: recentQuizzes || [],
        availableLessons: availableLessons || [],
      },
    });
  } catch (error) {
    console.error("Error fetching student analytics:", error);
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


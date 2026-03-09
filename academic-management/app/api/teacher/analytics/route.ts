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

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get students count
    const { count: studentsCount } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "student")
      .eq("added_by", user.id);

    // Get lessons count
    const { count: lessonsCount } = await supabase
      .from("lessons")
      .select("*", { count: "exact", head: true })
      .eq("teacher_id", user.id);

    // Get quizzes count
    const { count: quizzesCount } = await supabase
      .from("quizzes")
      .select("*", { count: "exact", head: true })
      .eq("teacher_id", user.id);

    // Get attendance data for this teacher's students
    const { data: students } = await supabase
      .from("profiles")
      .select("id")
      .eq("role", "student")
      .eq("added_by", user.id);

    const studentIds = students?.map((s) => s.id) || [];

    let attendanceData = null;
    let attendanceRate = 0;
    let attendanceStats = {
      present: 0,
      absent: 0,
      late: 0,
      excused: 0,
    };

    if (studentIds.length > 0) {
      const { data: attendance } = await supabase
        .from("attendance")
        .select("status")
        .eq("teacher_id", user.id)
        .in("student_id", studentIds);

      if (attendance && attendance.length > 0) {
        attendanceStats = {
          present:
            attendance.filter((a) => a.status === "present").length || 0,
          absent: attendance.filter((a) => a.status === "absent").length || 0,
          late: attendance.filter((a) => a.status === "late").length || 0,
          excused: attendance.filter((a) => a.status === "excused").length || 0,
        };

        const total = attendance.length;
        const present = attendanceStats.present;
        attendanceRate = total > 0 ? (present / total) * 100 : 0;

        attendanceData = attendance;
      }
    }

    // Get quiz performance data
    const { data: studentQuizzes } = await supabase
      .from("student_quizzes")
      .select("score, quiz_id")
      .in(
        "student_id",
        studentIds.length > 0 ? studentIds : ["00000000-0000-0000-0000-000000000000"]
      );

    let quizStatistics = {
      totalAttempts: 0,
      averageScore: 0,
      scores: [] as number[],
    };

    if (studentQuizzes && studentQuizzes.length > 0) {
      const scores = studentQuizzes
        .map((q) => Number(q.score) || 0)
        .filter((s) => s > 0);
      const totalScore = scores.reduce((sum, score) => sum + score, 0);

      quizStatistics = {
        totalAttempts: studentQuizzes.length,
        averageScore: scores.length > 0 ? totalScore / scores.length : 0,
        scores,
      };
    }

    // Get attendance data with dates for last 7 days
    const attendanceTrendData: Array<{ date: string; present: number; absent: number; late: number }> = [];
    const today = new Date();
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const { data: dayAttendance } = await supabase
        .from("attendance")
        .select("status")
        .eq("teacher_id", user.id)
        .eq("date", dateStr)
        .in("student_id", studentIds.length > 0 ? studentIds : ["00000000-0000-0000-0000-000000000000"]);

      attendanceTrendData.push({
        date: dateStr,
        present: dayAttendance?.filter((a) => a.status === "present").length || 0,
        absent: dayAttendance?.filter((a) => a.status === "absent").length || 0,
        late: dayAttendance?.filter((a) => a.status === "late").length || 0,
      });
    }

    // Get quiz performance over time (last 7 days)
    const quizPerformanceTrend: Array<{ date: string; averageScore: number; totalAttempts: number }> = [];
    
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const { data: dayQuizzes } = await supabase
        .from("student_quizzes")
        .select("score")
        .in("student_id", studentIds.length > 0 ? studentIds : ["00000000-0000-0000-0000-000000000000"])
        .gte("attempted_at", `${dateStr}T00:00:00`)
        .lt("attempted_at", `${dateStr}T23:59:59`);

      const scores = (dayQuizzes || [])
        .map((q) => Number(q.score) || 0)
        .filter((s) => s > 0);
      const avgScore = scores.length > 0 
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length 
        : 0;

      quizPerformanceTrend.push({
        date: dateStr,
        averageScore: Math.round(avgScore * 10) / 10,
        totalAttempts: dayQuizzes?.length || 0,
      });
    }

    // Get teacher activity over last 30 days (lessons and quizzes created)
    const activityData: Array<{ date: string; lessons: number; quizzes: number }> = [];
    
    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const { count: dayLessons } = await supabase
        .from("lessons")
        .select("*", { count: "exact", head: true })
        .eq("teacher_id", user.id)
        .gte("created_at", `${dateStr}T00:00:00`)
        .lt("created_at", `${dateStr}T23:59:59`);

      const { count: dayQuizzes } = await supabase
        .from("quizzes")
        .select("*", { count: "exact", head: true })
        .eq("teacher_id", user.id)
        .gte("created_at", `${dateStr}T00:00:00`)
        .lt("created_at", `${dateStr}T23:59:59`);

      activityData.push({
        date: dateStr,
        lessons: dayLessons || 0,
        quizzes: dayQuizzes || 0,
      });
    }

    // Get recent lessons
    const { data: recentLessons } = await supabase
      .from("lessons")
      .select("id, title, created_at")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    // Get recent quizzes
    const { data: recentQuizzes } = await supabase
      .from("quizzes")
      .select("id, title, created_at")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false })
      .limit(5);

    return NextResponse.json({
      analytics: {
        studentsCount: studentsCount || 0,
        lessonsCount: lessonsCount || 0,
        quizzesCount: quizzesCount || 0,
        attendanceRate: Math.round(attendanceRate * 100) / 100,
        attendanceStats,
        quizStatistics,
        recentLessons: recentLessons || [],
        recentQuizzes: recentQuizzes || [],
        // Meaningful time-series data
        attendanceTrend: attendanceTrendData,
        quizPerformanceTrend,
        activityData,
      },
    });
  } catch (error) {
    console.error("Error fetching teacher analytics:", error);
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


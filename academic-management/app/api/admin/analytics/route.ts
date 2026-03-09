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

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get counts
    const { count: activeTeachers } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "teacher");

    const { count: studentsCount } = await supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .eq("role", "student");

    const { count: lessonsCount } = await supabase
      .from("lessons")
      .select("*", { count: "exact", head: true });

    const { count: quizzesCount } = await supabase
      .from("quizzes")
      .select("*", { count: "exact", head: true });

    // Get attendance data
    // For admin, we need to use service role to bypass RLS
    // RLS policy only allows: (auth.uid() = student_id) OR (auth.uid() = teacher_id)
    // Admin doesn't match either condition, so we use service role client
    const { createClient: createAdminClient } = await import(
      "@supabase/supabase-js"
    );
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data: attendanceData } = await adminClient
      .from("attendance")
      .select("status, date");

    // Normalize dates to YYYY-MM-DD format
    // Supabase returns DATE type as string in YYYY-MM-DD format, but handle all cases
    const normalizedAttendanceData = (attendanceData || []).map((a) => {
      let dateStr = a.date;

      // If it's already a string in YYYY-MM-DD format, use it directly
      if (typeof dateStr === "string" && /^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        // Already in correct format
      } else if (dateStr instanceof Date) {
        // Convert Date object to YYYY-MM-DD
        dateStr = dateStr.toISOString().split("T")[0];
      } else if (typeof dateStr === "string") {
        // Try to parse other string formats
        const parsed = new Date(dateStr);
        if (!isNaN(parsed.getTime())) {
          dateStr = parsed.toISOString().split("T")[0];
        }
      } else {
        // Fallback: convert to string
        dateStr = String(dateStr);
      }

      return {
        ...a,
        date: dateStr,
      };
    });

    // Calculate attendance overview
    const presentCount =
      normalizedAttendanceData.filter((a) => a.status === "present").length ||
      0;
    const absentCount =
      normalizedAttendanceData.filter((a) => a.status === "absent").length || 0;
    const lateCount =
      normalizedAttendanceData.filter((a) => a.status === "late").length || 0;
    const excusedCount =
      normalizedAttendanceData.filter((a) => a.status === "excused").length ||
      0;
    const totalAttendance = normalizedAttendanceData.length || 0;
    const attendanceRate =
      totalAttendance > 0
        ? ((presentCount + excusedCount) / totalAttendance) * 100
        : 0;

    // Get quiz performance data
    const { data: quizData } = await supabase
      .from("student_quizzes")
      .select("score, attempted_at");

    const totalAttempts = quizData?.length || 0;
    const scores =
      quizData?.map((q) => Number(q.score) || 0).filter((s) => s > 0) || [];
    const averageScore =
      scores.length > 0
        ? scores.reduce((sum, s) => sum + s, 0) / scores.length
        : 0;

    // Get attendance trend for last 7 days OR use dates with actual data
    // Get unique dates from attendance data (sorted, most recent first)
    const uniqueDates = [
      ...new Set(normalizedAttendanceData.map((a) => a.date)),
    ].sort((a, b) => b.localeCompare(a)); // Sort descending (newest first)

    // Get the most recent 7 dates that have data, OR use last 7 days from today
    const today = new Date();
    const last7Days: string[] = [];

    // Generate last 7 days from today
    for (let i = 6; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      last7Days.push(date.toISOString().split("T")[0]);
    }

    // Use dates with actual data if they exist, otherwise use last 7 days
    const datesToUse =
      uniqueDates.length > 0
        ? uniqueDates.slice(0, 7).reverse() // Use up to 7 most recent dates with data
        : last7Days;

    const attendanceTrend: Array<{
      date: string;
      present: number;
      absent: number;
      late: number;
    }> = datesToUse.map((dateStr) => {
      const dayAttendance =
        normalizedAttendanceData.filter((a) => a.date === dateStr) || [];

      return {
        date: dateStr,
        present:
          dayAttendance.filter((a) => a.status === "present").length || 0,
        absent: dayAttendance.filter((a) => a.status === "absent").length || 0,
        late: dayAttendance.filter((a) => a.status === "late").length || 0,
      };
    });

    // Get activity trend (lessons and quizzes created) for last 30 days
    const activityTrend: Array<{
      date: string;
      lessons: number;
      quizzes: number;
    }> = [];

    for (let i = 29; i >= 0; i--) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split("T")[0];

      const { count: dayLessons } = await supabase
        .from("lessons")
        .select("*", { count: "exact", head: true })
        .gte("created_at", `${dateStr}T00:00:00`)
        .lt("created_at", `${dateStr}T23:59:59`);

      const { count: dayQuizzes } = await supabase
        .from("quizzes")
        .select("*", { count: "exact", head: true })
        .gte("created_at", `${dateStr}T00:00:00`)
        .lt("created_at", `${dateStr}T23:59:59`);

      activityTrend.push({
        date: dateStr,
        lessons: dayLessons || 0,
        quizzes: dayQuizzes || 0,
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
        quizData?.filter(
          (q) => q.attempted_at && q.attempted_at.startsWith(dateStr)
        ) || [];

      const dayScores = dayQuizzes
        .map((q) => Number(q.score) || 0)
        .filter((s) => s > 0);
      const dayAvgScore =
        dayScores.length > 0
          ? dayScores.reduce((sum, s) => sum + s, 0) / dayScores.length
          : 0;

      quizPerformanceTrend.push({
        date: dateStr,
        averageScore: Math.round(dayAvgScore * 10) / 10,
        totalAttempts: dayQuizzes.length,
      });
    }

    // Get lesson trends by month (last 6 months)
    const { data: lessonsData } = await supabase
      .from("lessons")
      .select("created_at")
      .order("created_at", { ascending: false })
      .limit(1000);

    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);

    const recentLessons =
      lessonsData?.filter((l) => new Date(l.created_at) >= sixMonthsAgo) || [];

    const lessonTrendsByMonth: Record<string, number> = {};
    recentLessons.forEach((lesson) => {
      const month = new Date(lesson.created_at).toLocaleDateString("en-US", {
        month: "short",
        year: "numeric",
      });
      lessonTrendsByMonth[month] = (lessonTrendsByMonth[month] || 0) + 1;
    });

    return NextResponse.json({
      analytics: {
        activeTeachers: activeTeachers || 0,
        studentsCount: studentsCount || 0,
        lessonsCount: lessonsCount || 0,
        quizzesCount: quizzesCount || 0,
        attendanceOverview: {
          present: presentCount,
          absent: absentCount,
          late: lateCount,
          excused: excusedCount,
          total: totalAttendance,
          rate: Math.round(attendanceRate * 10) / 10,
        },
        quizStatistics: {
          totalAttempts,
          averageScore: Math.round(averageScore * 10) / 10,
          totalQuizzes: quizzesCount || 0,
        },
        attendanceTrend,
        activityTrend,
        quizPerformanceTrend,
        lessonTrends: Object.entries(lessonTrendsByMonth)
          .slice(-6)
          .map(([name, value]) => ({ name, value })),
      },
    });
  } catch (error) {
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

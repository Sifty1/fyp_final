"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserRole } from "@/lib/hooks/useUserRole";
import { useOfflineAnalytics } from "@/lib/hooks/useOfflineAnalytics";
import { Sidebar } from "@/components/sidebar";
import {
  Loader2,
  BookOpen,
  FileQuestion,
  TrendingUp,
  Clock,
  Wifi,
  WifiOff,
  Eye,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  AttendanceTrendChart,
  QuizPerformanceChart,
} from "@/components/charts";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";

interface Analytics {
  lessonsCount: number;
  quizzesCount: number;
  attendanceRate: number;
  averageScore: number;
  totalQuizAttempts: number;
  attendanceStats: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
  quizPerformanceTrend: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  recentQuizzes: Array<{
    id: string;
    score: number;
    attempted_at: string;
    quizzes: {
      id: string;
      title: string;
    };
  }>;
  availableLessons: Array<{
    id: string;
    title: string;
    created_at: string;
  }>;
}

export default function StudentDashboard() {
  const { role, loading: roleLoading } = useUserRole();
  const router = useRouter();
  const { analytics, loading, error, isOnline, isOffline, refetch } =
    useOfflineAnalytics();

  // Allow access if role is student, or if offline (to allow cached data)
  // Check role only if we have it, otherwise allow access when offline
  if (roleLoading && navigator.onLine) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              Loading...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Allow access when offline or if role is student
  if (role !== "student" && navigator.onLine) return null;

  if (loading) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              Loading dashboard...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-sm sm:text-base text-muted-foreground px-4">
                {error || "Failed to load analytics"}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="flex">
      <Sidebar userRole="student" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mb-6 sm:mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                Student Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Overview of your academic performance and activities
              </p>
            </div>
            <div className="flex items-center gap-2">
              {isOffline ? (
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500">
                  <WifiOff className="h-4 w-4" />
                  <span className="text-xs sm:text-sm">Offline Mode</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-green-600 dark:text-green-500">
                  <Wifi className="h-4 w-4" />
                  <span className="text-xs sm:text-sm">Online</span>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-6 mb-4 sm:mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Available Lessons
                </CardTitle>
                <div className="flex items-center gap-1">
                  <div
                    onClick={() => router.push("/student/lessons")}
                    className="text-xs sm:text-sm cursor-pointer"
                  >
                    View all
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.lessonsCount}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Lessons from your teacher
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.2 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Available Quizzes
                </CardTitle>
                <div className="flex items-center gap-1">
                  <div
                    onClick={() => router.push("/student/quizzes")}
                    className="text-xs sm:text-sm cursor-pointer"
                  >
                    View all
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.quizzesCount}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Quizzes from your teacher
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Attendance Rate
                </CardTitle>
                <div className="flex items-center gap-1">
                  <div
                    onClick={() => router.push("/student/attendance")}
                    className="text-xs sm:text-sm cursor-pointer"
                  >
                    View all
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.attendanceRate.toFixed(1)}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Present attendance rate
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.4 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Average Score
                </CardTitle>
                <div className="flex items-center gap-1">
                  <div
                    onClick={() => router.push("/student/quizzes")}
                    className="text-xs sm:text-sm cursor-pointer"
                  >
                    View all
                  </div>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.averageScore.toFixed(1)}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  {analytics.totalQuizAttempts} quiz attempts
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <AttendanceTrendChart
            data={analytics.attendanceTrend || []}
            title="My Attendance Trend (Last 7 Days)"
            loading={false}
          />
          <QuizPerformanceChart
            data={analytics.quizPerformanceTrend || []}
            title="My Quiz Performance Over Time"
            loading={false}
          />
        </div>

        {/* Recent Activity Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          {/* Recent Quiz Attempts */}
          <Card className="overflow-hidden w-full max-w-full">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
              <CardTitle className="text-base sm:text-lg">
                Recent Quiz Attempts
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 overflow-hidden max-w-full">
              {analytics.recentQuizzes && analytics.recentQuizzes.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                  {analytics.recentQuizzes.map((attempt: any) => (
                    <div
                      key={attempt.id}
                      className="flex items-center justify-between p-2 sm:p-3 rounded-lg border bg-card gap-2 sm:gap-4"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-xs sm:text-sm truncate">
                          {attempt.quizzes?.title || "Quiz"}
                        </p>
                        <p className="text-[10px] sm:text-xs text-muted-foreground">
                          {new Date(attempt.attempted_at).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        <p className="font-bold text-sm sm:text-lg">
                          {attempt.score?.toFixed(0) || 0}%
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-muted-foreground text-center py-4">
                  No quiz attempts yet
                </p>
              )}
            </CardContent>
          </Card>

          {/* Available Lessons */}
          <Card className="overflow-hidden w-full max-w-full">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
              <CardTitle className="text-base sm:text-lg">
                Recent Lessons
              </CardTitle>
            </CardHeader>
            <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 overflow-hidden max-w-full">
              {analytics.availableLessons &&
              analytics.availableLessons.length > 0 ? (
                <div className="space-y-2 sm:space-y-3">
                  {analytics.availableLessons.map((lesson: any) => (
                    <Link key={lesson.id} href={`/student/lessons`}>
                      <div className="flex items-center justify-between p-2 sm:p-3 rounded-lg border bg-card hover:bg-muted/50 transition-colors cursor-pointer gap-2 sm:gap-4">
                        <div className="flex-1 min-w-0">
                          <p className="font-medium text-xs sm:text-sm truncate">
                            {lesson.title}
                          </p>
                          <p className="text-[10px] sm:text-xs text-muted-foreground">
                            {new Date(lesson.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="shrink-0 text-xs sm:text-sm"
                        >
                          View
                        </Button>
                      </div>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-xs sm:text-sm text-muted-foreground text-center py-4">
                  No lessons available yet
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

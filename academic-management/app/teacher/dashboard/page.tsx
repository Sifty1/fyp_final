"use client";

import { useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserRole } from "@/lib/hooks/useUserRole";
import { useOfflineTeacherAnalytics } from "@/lib/hooks/useOfflineTeacherAnalytics";
import { Sidebar } from "@/components/sidebar";
import {
  Loader2,
  Users,
  BookOpen,
  FileQuestion,
  TrendingUp,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion } from "framer-motion";
import {
  AttendanceTrendChart,
  AttendanceDistributionChart,
  QuizPerformanceChart,
  ActivityChart,
} from "@/components/charts";
import { useRouter } from "next/navigation";

interface Analytics {
  studentsCount: number;
  lessonsCount: number;
  quizzesCount: number;
  attendanceRate: number;
  attendanceStats: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
  quizStatistics: {
    totalAttempts: number;
    averageScore: number;
  };
  // Meaningful time-series data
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
  activityData: Array<{ date: string; lessons: number; quizzes: number }>;
}

export default function TeacherDashboard() {
  const { role, loading: roleLoading } = useUserRole();
  const router = useRouter();
  const { analytics, loading, error, isOnline, isOffline, refetch } =
    useOfflineTeacherAnalytics();

  // Allow access if role is teacher, or if offline (to allow cached data)
  // Check role only if we have it, otherwise allow access when offline
  if (roleLoading && navigator.onLine) {
    return (
      <div className="flex">
        <Sidebar userRole="teacher" />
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

  // Allow access when offline or if role is teacher
  if (role !== "teacher" && navigator.onLine) return null;

  if (loading) {
    return (
      <div className="flex">
        <Sidebar userRole="teacher" />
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
        <Sidebar userRole="teacher" />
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
      <Sidebar userRole="teacher" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
        >
          <div className="mb-6 sm:mb-8 flex items-center justify-between">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold">
                Teacher Dashboard
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Overview of your teaching activities and student performance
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
                  My Students
                </CardTitle>
                <div
                  onClick={() => router.push("/teacher/students")}
                  className="text-xs sm:text-sm cursor-pointer"
                >
                  View all
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.studentsCount}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total registered students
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
                  Lessons
                </CardTitle>
                <div
                  onClick={() => router.push("/teacher/lessons")}
                  className="text-xs sm:text-sm cursor-pointer"
                >
                  View all
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.lessonsCount}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total lessons created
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
                  Quizzes
                </CardTitle>
                <div
                  onClick={() => router.push("/teacher/quizzes")}
                  className="text-xs sm:text-sm cursor-pointer"
                >
                  View all
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.quizzesCount}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total quizzes created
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
                  Attendance Rate
                </CardTitle>
                <div
                  onClick={() => router.push("/teacher/attendance")}
                  className="text-xs sm:text-sm cursor-pointer"
                >
                  View all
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
        </div>

        {/* Meaningful Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <AttendanceTrendChart
            data={analytics.attendanceTrend || []}
            title="Attendance Trend (Last 7 Days)"
            loading={false}
          />
          <AttendanceDistributionChart
            data={analytics.attendanceStats}
            title="Overall Attendance Distribution"
            loading={false}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <ActivityChart
            data={analytics.activityData || []}
            title="Your Activity (Last 30 Days)"
            loading={false}
          />
          <QuizPerformanceChart
            data={analytics.quizPerformanceTrend || []}
            title="Quiz Performance Over Time"
            loading={false}
          />
        </div>
      </div>
    </div>
  );
}

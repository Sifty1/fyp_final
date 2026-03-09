"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useUserRole } from "@/lib/hooks/useUserRole";
import { useOfflineAdminAnalytics } from "@/lib/hooks/useOfflineAdminAnalytics";
import { Sidebar } from "@/components/sidebar";
import {
  Loader2,
  Users,
  BookOpen,
  FileQuestion,
  GraduationCap,
  TrendingUp,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  AttendanceChart,
  AttendancePieChart,
  AttendanceTrendChart,
  ActivityChart,
  QuizPerformanceChart,
  TrendChart,
} from "@/components/charts";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";

interface Analytics {
  activeTeachers: number;
  studentsCount: number;
  lessonsCount: number;
  quizzesCount: number;
  attendanceOverview: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    rate: number;
  };
  quizStatistics: {
    totalAttempts: number;
    averageScore: number;
    totalQuizzes: number;
  };
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
  activityTrend: Array<{
    date: string;
    lessons: number;
    quizzes: number;
  }>;
  quizPerformanceTrend: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  lessonTrends: Array<{
    name: string;
    value: number;
  }>;
}

export default function AdminDashboard() {
  const { role, loading: roleLoading } = useUserRole();
  const router = useRouter();
  const { analytics, loading, error, isOnline, isOffline, refetch } =
    useOfflineAdminAnalytics();

  // Allow access if role is admin, or if offline (to allow cached data)
  // Check role only if we have it, otherwise allow access when offline
  if (roleLoading && navigator.onLine) {
    return (
      <div className="flex">
        <Sidebar userRole="admin" />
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

  // Allow access when offline or if role is admin
  if (role !== "admin" && navigator.onLine) return null;

  if (loading) {
    return (
      <div className="flex">
        <Sidebar userRole="admin" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              Loading dashboard analytics...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="flex">
        <Sidebar userRole="admin" />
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

  const attendanceChartData = [
    { name: "Present", value: analytics.attendanceOverview.present || 0 },
    { name: "Absent", value: analytics.attendanceOverview.absent || 0 },
    { name: "Late", value: analytics.attendanceOverview.late || 0 },
    { name: "Excused", value: analytics.attendanceOverview.excused || 0 },
  ];

  const pieChartData = [
    { name: "Present", value: analytics.attendanceOverview.present || 0 },
    { name: "Absent", value: analytics.attendanceOverview.absent || 0 },
    { name: "Late", value: analytics.attendanceOverview.late || 0 },
    { name: "Excused", value: analytics.attendanceOverview.excused || 0 },
  ];

  const activityData = [
    { name: "Teachers", value: analytics.activeTeachers || 0 },
    { name: "Students", value: analytics.studentsCount || 0 },
    { name: "Lessons", value: analytics.lessonsCount || 0 },
    { name: "Quizzes", value: analytics.quizzesCount || 0 },
  ];

  return (
    <div className="flex">
      <Sidebar userRole="admin" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-6 sm:mb-8 flex items-center justify-between"
        >
          <h1 className="text-2xl sm:text-3xl font-bold">Admin Dashboard</h1>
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
        </motion.div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3 gap-3 sm:gap-4 mb-6 sm:mb-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Teachers
                </CardTitle>
                <div
                  onClick={() => router.push("/admin/teachers")}
                  className="text-xs sm:text-sm cursor-pointer"
                >
                  View all
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.activeTeachers || 0}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Active teachers
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.15 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Students
                </CardTitle>
                <GraduationCap className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.studentsCount || 0}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total students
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
                <BookOpen className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.lessonsCount || 0}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total lessons
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.25 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Quizzes
                </CardTitle>
                <FileQuestion className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.quizzesCount || 0}
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total quizzes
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
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold text-green-600">
                  {analytics.attendanceOverview.rate?.toFixed(1) || "0.0"}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  {analytics.attendanceOverview.total || 0} total records
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.35 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Avg Quiz Score
                </CardTitle>
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {analytics.quizStatistics.averageScore?.toFixed(1) || "0.0"}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  {analytics.quizStatistics.totalAttempts || 0} attempts
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <AttendanceTrendChart
            data={analytics.attendanceTrend || []}
            title="Attendance Trend (Last 7 Days)"
          />
          <AttendancePieChart
            data={pieChartData}
            title="Attendance Distribution"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <ActivityChart
            data={analytics.activityTrend || []}
            title="Content Creation Activity (Last 30 Days)"
          />
          <QuizPerformanceChart
            data={analytics.quizPerformanceTrend || []}
            title="Quiz Performance (Last 7 Days)"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6">
          <AttendanceChart
            data={attendanceChartData}
            title="Attendance Overview"
          />
          <TrendChart
            data={analytics.lessonTrends || []}
            title="Lessons Created (Last 6 Months)"
          />
        </div>
      </div>
    </div>
  );
}

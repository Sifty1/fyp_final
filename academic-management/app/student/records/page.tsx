"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Loader2,
  RefreshCw,
  Calendar,
  FileQuestion,
  TrendingUp,
  CheckCircle2,
  XCircle,
  Clock,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";

interface AttendanceRecord {
  id: string;
  date: string;
  status: string;
  method: string;
  created_at: string;
  profiles: {
    id: string;
    full_name: string;
    email: string;
  };
}

interface QuizRecord {
  id: string;
  score: number;
  attempted_at: string;
  quizzes: {
    id: string;
    title: string;
    profiles: {
      id: string;
      full_name: string;
      email: string;
    };
  };
}

interface Records {
  attendance: AttendanceRecord[];
  quizzes: QuizRecord[];
}

export default function StudentRecordsPage() {
  const [records, setRecords] = useState<Records | null>(null);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  useEffect(() => {
    fetchRecords();
  }, []);

  const fetchRecords = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/student/records");
      const data = await res.json();

      if (res.ok) {
        setRecords(data);
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to fetch records. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch records",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const getAttendanceStatusBadge = (status: string) => {
    const statusConfig = {
      present: {
        label: "Present",
        icon: CheckCircle2,
        className: "bg-green-500 hover:bg-green-600",
      },
      absent: {
        label: "Absent",
        icon: XCircle,
        className: "bg-red-500 hover:bg-red-600",
      },
      late: {
        label: "Late",
        icon: Clock,
        className: "bg-yellow-500 hover:bg-yellow-600",
      },
      excused: {
        label: "Excused",
        icon: Clock,
        className: "bg-blue-500 hover:bg-blue-600",
      },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || {
      label: status,
      icon: Clock,
      className: "bg-gray-500",
    };

    const Icon = config.icon;

    return (
      <Badge variant="default" className={config.className}>
        <Icon className="w-3 h-3 mr-1" />
        {config.label}
      </Badge>
    );
  };

  const getScoreBadge = (score: number) => {
    const scoreNum = Number(score);
    const colorClass =
      scoreNum >= 80
        ? "bg-green-500 hover:bg-green-600"
        : scoreNum >= 60
        ? "bg-yellow-500 hover:bg-yellow-600"
        : "bg-red-500 hover:bg-red-600";

    return (
      <Badge variant="default" className={colorClass}>
        {scoreNum.toFixed(0)}%
      </Badge>
    );
  };

  if (loading) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              Loading records...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!records) {
    return null;
  }

  // Calculate stats
  const totalAttendance = records.attendance.length;
  const presentCount = records.attendance.filter(
    (a) => a.status === "present"
  ).length;
  const attendanceRate =
    totalAttendance > 0 ? (presentCount / totalAttendance) * 100 : 0;

  const totalQuizzes = records.quizzes.length;
  const avgScore =
    totalQuizzes > 0
      ? records.quizzes.reduce((sum, q) => sum + Number(q.score || 0), 0) /
        totalQuizzes
      : 0;

  return (
    <div className="flex">
      <Sidebar userRole="student" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">My Records</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              View your attendance and quiz performance
            </p>
          </div>
          <Button onClick={fetchRecords} variant="outline" disabled={loading} className="w-full sm:w-auto shrink-0">
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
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
                  Total Attendance
                </CardTitle>
                <Calendar className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">{totalAttendance}</div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  {presentCount} present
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
                  Attendance Rate
                </CardTitle>
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {attendanceRate.toFixed(1)}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Present rate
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
                  Quiz Attempts
                </CardTitle>
                <FileQuestion className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">{totalQuizzes}</div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Total attempts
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
                <TrendingUp className="h-3 w-3 sm:h-4 sm:w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6">
                <div className="text-xl sm:text-2xl font-bold">
                  {avgScore.toFixed(1)}%
                </div>
                <p className="text-[10px] sm:text-xs text-muted-foreground mt-1">
                  Quiz average
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Attendance Records Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-4 sm:mb-6 min-w-0 w-full"
        >
          <DataTable
            title={
              <span className="text-sm sm:text-base">
                Attendance Records ({records.attendance.length})
              </span>
            }
            columns={[
              {
                key: "date",
                label: "Date",
                className: "min-w-[150px]",
                render: (record) => (
                  <div className="flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-muted-foreground" />
                    <span>
                      {new Date(record.date).toLocaleDateString("en-US", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                ),
              },
              {
                key: "status",
                label: "Status",
                className: "min-w-[150px]",
                render: (record) => getAttendanceStatusBadge(record.status),
              },
              {
                key: "method",
                label: "Method",
                className: "min-w-[120px]",
                render: (record) => (
                  <Badge variant="outline">
                    {record.method === "qr" ? "QR Code" : "Manual"}
                  </Badge>
                ),
              },
              {
                key: "teacher",
                label: "Teacher",
                className: "min-w-[200px]",
                render: (record) => (
                  <UserAvatar
                    name={record.profiles?.full_name || "Unknown"}
                    email={record.profiles?.email || ""}
                    variant="secondary"
                  />
                ),
              },
            ]}
            data={records.attendance}
            loading={false}
            emptyMessage="No attendance records found"
            emptyIcon={
              <Calendar className="w-12 h-12 text-muted-foreground" />
            }
          />
        </motion.div>

        {/* Quiz Records Table */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="min-w-0 w-full"
        >
          <DataTable
            title={
              <span className="text-sm sm:text-base">
                Quiz Performance ({records.quizzes.length})
              </span>
            }
            columns={[
              {
                key: "quiz",
                label: "Quiz",
                className: "min-w-[250px]",
                render: (record) => (
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      <FileQuestion className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">
                        {record.quizzes?.title || "Quiz"}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(record.attempted_at).toLocaleDateString(
                          "en-US",
                          {
                            year: "numeric",
                            month: "long",
                            day: "numeric",
                          }
                        )}
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                key: "score",
                label: "Score",
                className: "min-w-[120px]",
                render: (record) => getScoreBadge(record.score),
              },
              {
                key: "teacher",
                label: "Teacher",
                className: "min-w-[200px]",
                render: (record) => (
                  <UserAvatar
                    name={
                      record.quizzes?.profiles?.full_name || "Unknown"
                    }
                    email={record.quizzes?.profiles?.email || ""}
                    variant="secondary"
                  />
                ),
              },
            ]}
            data={records.quizzes}
            loading={false}
            emptyMessage="No quiz attempts found"
            emptyIcon={
              <FileQuestion className="w-12 h-12 text-muted-foreground" />
            }
          />
        </motion.div>
      </div>
    </div>
  );
}

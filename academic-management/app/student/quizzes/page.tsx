"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useRouter } from "next/navigation";
import { useOfflineQuizzes } from "@/lib/hooks/useOfflineQuizzes";
import {
  Loader2,
  FileQuestion,
  RefreshCw,
  CheckCircle2,
  Clock,
  ArrowRight,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";

interface Quiz {
  id: string;
  title: string;
  questions: any[] | string;
  created_at: string;
  profiles: {
    id: string;
    full_name: string;
    email: string;
  };
  attempted: boolean;
  score: number | null;
  attempted_at: string | null;
}

export default function StudentQuizzesPage() {
  const { quizzes, loading, error, isOnline, isOffline, refetch } =
    useOfflineQuizzes();
  const router = useRouter();
  const { toast } = useToast();

  const fetchQuizzes = async () => {
    try {
      await refetch();
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Failed to fetch quizzes",
        variant: "destructive",
      });
    }
  };

  // Show error toast when error state changes
  useEffect(() => {
    if (error) {
      toast({
        title: "Error",
        description: error,
        variant: "destructive",
      });
    }
  }, [error, toast]);

  const handleStartQuiz = (quizId: string) => {
    router.push(`/student/quizzes/${quizId}`);
  };

  const getStatusBadge = (quiz: Quiz) => {
    if (quiz.attempted) {
      return (
        <Badge variant="default" className="bg-green-500 hover:bg-green-600">
          <CheckCircle2 className="w-3 h-3 mr-1" />
          Completed
        </Badge>
      );
    }
    return (
      <Badge variant="secondary">
        <Clock className="w-3 h-3 mr-1" />
        Not Attempted
      </Badge>
    );
  };

  const getScoreDisplay = (quiz: Quiz) => {
    if (quiz.attempted && quiz.score !== null) {
      const scoreNum = Number(quiz.score);
      const scoreColor =
        scoreNum >= 80
          ? "text-green-600"
          : scoreNum >= 60
          ? "text-yellow-600"
          : "text-red-600";
      return (
        <span className={`font-bold ${scoreColor}`}>
          {scoreNum.toFixed(0)}%
        </span>
      );
    }
    return <span className="text-muted-foreground">—</span>;
  };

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
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold">
                Available Quizzes
              </h1>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Take quizzes from your teacher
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
          <Button
            onClick={fetchQuizzes}
            variant="outline"
            disabled={loading}
            className="w-full sm:w-auto shrink-0"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${loading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <DataTable
            title={`Available Quizzes (${quizzes.length})`}
            columns={[
              {
                key: "title",
                label: "Quiz",
                className: "min-w-[250px]",
                render: (quiz) => (
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      <FileQuestion className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{quiz.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {quiz.questions?.length || 0} questions • Created{" "}
                        {new Date(quiz.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                key: "teacher",
                label: "Teacher",
                className: "min-w-[200px]",
                render: (quiz) => (
                  <UserAvatar
                    name={quiz.profiles?.full_name || "Unknown"}
                    email={quiz.profiles?.email || ""}
                    variant="primary"
                  />
                ),
              },
              {
                key: "status",
                label: "Status",
                className: "min-w-[150px]",
                render: (quiz) => getStatusBadge(quiz),
              },
              {
                key: "score",
                label: "Score",
                className: "min-w-[100px]",
                render: (quiz) => getScoreDisplay(quiz),
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[150px] text-right",
                render: (quiz) => (
                  <div className="flex justify-end">
                    {quiz.attempted ? (
                      <div className="text-sm text-muted-foreground">
                        Attempted on{" "}
                        {quiz.attempted_at
                          ? new Date(quiz.attempted_at).toLocaleDateString()
                          : "—"}
                      </div>
                    ) : (
                      <Button
                        onClick={() => handleStartQuiz(quiz.id)}
                        size="sm"
                      >
                        Start Quiz
                        <ArrowRight className="ml-2 h-4 w-4" />
                      </Button>
                    )}
                  </div>
                ),
              },
            ]}
            data={quizzes}
            loading={loading}
            emptyMessage="No quizzes available"
            emptyIcon={
              <FileQuestion className="w-12 h-12 text-muted-foreground" />
            }
          />
        </motion.div>
      </div>
    </div>
  );
}

"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import { useOfflineQuiz } from "@/lib/hooks/useOfflineQuiz";
import { QuizSyncService } from "@/lib/services/quizSyncService";
import { createClient } from "@/lib/supabase/client";
import {
  Loader2,
  FileQuestion,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronRight,
  ChevronLeft,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface Quiz {
  id: string;
  title: string;
  questions: Question[] | string; // Can be array or JSON string
}

export default function QuizAttemptPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const quizId = params.id as string;
  
  const {
    quiz: quizData,
    previousAttempt,
    loading,
    error,
    isOnline,
    isOffline,
    refetch,
  } = useOfflineQuiz(quizId);
  
  const [parsedQuestions, setParsedQuestions] = useState<Question[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});

  // Parse questions when quiz data changes
  useEffect(() => {
    if (quizData) {
      let questions: Question[] = [];
      if (quizData.questions) {
        if (typeof quizData.questions === "string") {
          try {
            questions = JSON.parse(quizData.questions);
          } catch (e) {
            console.error("Error parsing questions JSON:", e);
            questions = [];
          }
        } else if (Array.isArray(quizData.questions)) {
          questions = quizData.questions;
        }
      }
      setParsedQuestions(questions);
    }
  }, [quizData]);

  // Load previous answers if already attempted
  useEffect(() => {
    if (previousAttempt?.answers) {
      const prevAnswers: Record<number, string> = {};
      Object.keys(previousAttempt.answers).forEach((key) => {
        prevAnswers[parseInt(key)] = previousAttempt.answers[key];
      });
      setAnswers(prevAnswers);
    }
  }, [previousAttempt]);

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

  const handleAnswerChange = (answer: string) => {
    setAnswers((prev) => ({
      ...prev,
      [currentQuestionIndex]: answer,
    }));
  };

  const handleNext = () => {
    if (currentQuestionIndex < parsedQuestions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    }
  };

  const handlePrevious = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(currentQuestionIndex - 1);
    }
  };

  const calculateScore = () => {
    if (!parsedQuestions.length) return 0;

    let correct = 0;
    parsedQuestions.forEach((question, index) => {
      const studentAnswer = answers[index];
      // correctAnswer is an index (0, 1, 2, 3), so compare with option index
      const correctOptionIndex = question.options.findIndex(
        (opt, idx) => idx === question.correctAnswer
      );
      if (studentAnswer && question.options.indexOf(studentAnswer) === correctOptionIndex) {
        correct++;
      }
    });

    return Math.round((correct / parsedQuestions.length) * 100);
  };

  const handleSubmitQuiz = async () => {
    if (!quizData || !parsedQuestions.length) return;

    // Check if all questions are answered
    const unanswered = parsedQuestions.filter(
      (_, index) => !answers[index]
    );

    if (unanswered.length > 0) {
      toast({
        title: "Incomplete Quiz",
        description: `Please answer all ${unanswered.length} remaining question(s)`,
        variant: "destructive",
      });
      return;
    }

    setSubmitting(true);
    try {
      const score = calculateScore();

      // Convert answers to use question index as key
      const formattedAnswers: Record<string, string> = {};
      Object.keys(answers).forEach((key) => {
        formattedAnswers[key] = answers[parseInt(key)];
      });

      // Get user ID
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      
      const userId = user?.id || localStorage.getItem("student_user_id");
      
      if (!userId) {
        toast({
          title: "Error",
          description: "User not authenticated",
          variant: "destructive",
        });
        setSubmitting(false);
        return;
      }

      // Submit using sync service (handles offline)
      const result = await QuizSyncService.submitQuiz(
        userId,
        quizData.id,
        formattedAnswers,
        score
      );

      if (result.success) {
        if (result.synced) {
          toast({
            title: "Quiz Submitted!",
            description: `Your score: ${score}%`,
          });
        } else {
          toast({
            title: "Quiz Saved Offline",
            description: `Your score: ${score}%. Will sync when online.`,
          });
        }
        
        // Refresh quiz data to show updated status
        await refetch();
        
        // Navigate back to quizzes page
        router.push("/student/quizzes");
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to submit quiz. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error submitting quiz:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to submit quiz",
        variant: "destructive",
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <div className="flex flex-col items-center justify-center min-h-[calc(100vh-4rem)]">
            <Loader2 className="w-8 h-8 sm:w-12 sm:h-12 animate-spin text-primary mb-4" />
            <p className="text-sm sm:text-base text-muted-foreground text-center px-4">
              Loading quiz...
            </p>
          </div>
        </div>
      </div>
    );
  }

  if (!quizData || !parsedQuestions.length) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-sm sm:text-base text-muted-foreground px-4">
                {error || "No questions found in this quiz"}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // If already attempted, show results view
  if (previousAttempt) {
    return (
      <div className="flex">
        <Sidebar userRole="student" />
        <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="mb-6 sm:mb-8"
          >
            <Button
              variant="ghost"
              onClick={() => router.push("/student/quizzes")}
              className="mb-4 text-xs sm:text-sm"
            >
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Quizzes
            </Button>
            <div className="flex items-center justify-between mb-2">
              <h1 className="text-2xl sm:text-3xl font-bold">{quizData.title}</h1>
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
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Quiz Results - You have already completed this quiz
            </p>
          </motion.div>

          <Card className="overflow-hidden w-full max-w-full">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-0">
                <CardTitle className="text-base sm:text-lg">Your Score</CardTitle>
                <Badge
                  variant="default"
                  className={`text-sm sm:text-lg px-3 sm:px-4 py-1.5 sm:py-2 w-fit ${
                    previousAttempt.score >= 80
                      ? "bg-green-500"
                      : previousAttempt.score >= 60
                      ? "bg-yellow-500"
                      : "bg-red-500"
                  }`}
                >
                  {previousAttempt.score}%
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 overflow-hidden max-w-full">
              <p className="text-xs sm:text-sm text-muted-foreground mb-4">
                Attempted on:{" "}
                {new Date(previousAttempt.attempted_at).toLocaleString()}
              </p>

              <div className="space-y-4 sm:space-y-6">
                {parsedQuestions.map((question, index) => {
                  const studentAnswer = previousAttempt.answers?.[index];
                  const correctAnswerIndex = question.correctAnswer;
                  const correctAnswerText = question.options[correctAnswerIndex];
                  const isCorrect = studentAnswer === correctAnswerText;

                  return (
                    <div
                      key={index}
                      className={`p-3 sm:p-4 rounded-lg border-2 ${
                        isCorrect
                          ? "border-green-500 bg-green-50"
                          : "border-red-500 bg-red-50"
                      }`}
                    >
                      <div className="flex items-start gap-2 sm:gap-3 mb-3">
                        <div
                          className={`flex-shrink-0 w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center font-bold text-xs sm:text-sm ${
                            isCorrect
                              ? "bg-green-500 text-white"
                              : "bg-red-500 text-white"
                          }`}
                        >
                          {index + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium mb-3 text-sm sm:text-lg">{question.question}</p>
                          <div className="space-y-2">
                            {question.options.map((option, optIndex) => {
                              const isStudentAnswer = option === studentAnswer;
                              const isCorrectAnswer = optIndex === correctAnswerIndex;

                              return (
                                <div
                                  key={optIndex}
                                  className={`flex items-center gap-2 p-2 sm:p-3 rounded ${
                                    isCorrectAnswer
                                      ? "bg-green-100 border-2 border-green-500"
                                      : isStudentAnswer && !isCorrectAnswer
                                      ? "bg-red-100 border-2 border-red-500"
                                      : "bg-muted border"
                                  }`}
                                >
                                  {isCorrectAnswer && (
                                    <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 text-green-600 flex-shrink-0" />
                                  )}
                                  {isStudentAnswer && !isCorrectAnswer && (
                                    <XCircle className="w-4 h-4 sm:w-5 sm:h-5 text-red-600 flex-shrink-0" />
                                  )}
                                  <span className="flex-1 font-medium text-xs sm:text-sm sm:text-base break-words">{option}</span>
                                  {isCorrectAnswer && (
                                    <Badge
                                      variant="outline"
                                      className="bg-green-500 text-white border-0 text-[10px] sm:text-xs shrink-0"
                                    >
                                      Correct
                                    </Badge>
                                  )}
                                  {isStudentAnswer && !isCorrectAnswer && (
                                    <Badge
                                      variant="outline"
                                      className="bg-red-500 text-white border-0 text-[10px] sm:text-xs shrink-0"
                                    >
                                      Your Answer
                                    </Badge>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Current question
  const currentQuestion = parsedQuestions[currentQuestionIndex];
  const currentAnswer = answers[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / parsedQuestions.length) * 100;
  const answeredCount = Object.keys(answers).length;
  
  // Use quizData as quiz for compatibility
  const quiz = quizData;

  // Quiz attempt view - ONE QUESTION AT A TIME
  return (
    <div className="flex">
      <Sidebar userRole="student" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-4 sm:mb-6"
        >
          <Button
            variant="ghost"
            onClick={() => router.push("/student/quizzes")}
            className="mb-4 text-xs sm:text-sm"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Quizzes
          </Button>
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0">
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <h1 className="text-2xl sm:text-3xl font-bold">{quizData.title}</h1>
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
              <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                Question {currentQuestionIndex + 1} of {parsedQuestions.length}
              </p>
            </div>
            <Badge variant="outline" className="text-sm sm:text-lg px-3 sm:px-4 py-1.5 sm:py-2 w-fit">
              {answeredCount} / {parsedQuestions.length} Answered
            </Badge>
          </div>
        </motion.div>

        {/* Progress Bar */}
        <div className="mb-4 sm:mb-6">
          <div className="flex justify-between text-xs sm:text-sm text-muted-foreground mb-2">
            <span>Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <Progress value={progress} className="h-2" />
        </div>

        {/* Question Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={currentQuestionIndex}
            initial={{ opacity: 0, x: 50 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -50 }}
            transition={{ duration: 0.3 }}
            className="min-w-0 w-full"
          >
            <Card className="mb-4 sm:mb-6 overflow-hidden w-full max-w-full">
              <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
                <div className="flex items-start gap-2 sm:gap-3">
                  <div className="flex-shrink-0 w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold text-sm sm:text-lg">
                    {currentQuestionIndex + 1}
                  </div>
                  <CardTitle className="flex-1 text-base sm:text-xl min-w-0">
                    {currentQuestion.question}
                  </CardTitle>
                </div>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 overflow-hidden max-w-full">
                <RadioGroup
                  value={currentAnswer || ""}
                  onValueChange={handleAnswerChange}
                  className="space-y-2 sm:space-y-3"
                >
                  {currentQuestion.options.map((option, optIndex) => (
                    <div
                      key={optIndex}
                      className={`flex items-center space-x-2 sm:space-x-3 p-3 sm:p-4 rounded-lg border-2 transition-all cursor-pointer ${
                        currentAnswer === option
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-muted/50"
                      }`}
                      onClick={() => handleAnswerChange(option)}
                    >
                      <RadioGroupItem
                        value={option}
                        id={`q${currentQuestionIndex}-opt${optIndex}`}
                        className="flex-shrink-0"
                      />
                      <Label
                        htmlFor={`q${currentQuestionIndex}-opt${optIndex}`}
                        className="flex-1 cursor-pointer font-medium text-sm sm:text-base min-w-0 break-words"
                      >
                        {option}
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </CardContent>
            </Card>
          </motion.div>
        </AnimatePresence>

        {/* Navigation Footer */}
        <div className="flex flex-col sm:flex-row justify-between items-center gap-3 sm:gap-0 sticky bottom-0 bg-background border-t p-3 sm:p-4 rounded-t-lg shadow-lg -mx-4 sm:-mx-6 lg:-mx-8 -mb-4 sm:-mb-6 lg:-mb-8 px-4 sm:px-6 lg:px-8">
          <Button
            variant="outline"
            onClick={handlePrevious}
            disabled={currentQuestionIndex === 0}
            size="sm"
            className="w-full sm:w-auto shrink-0"
          >
            <ChevronLeft className="mr-2 h-4 w-4" />
            Previous
          </Button>

          <div className="flex items-center gap-2 sm:gap-4 order-3 sm:order-2">
            <div className="flex gap-0.5 sm:gap-1 flex-wrap max-w-[150px] sm:max-w-none">
              {parsedQuestions.map((_, index) => (
                <div
                  key={index}
                  className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-full ${
                    answers[index]
                      ? "bg-green-500"
                      : index === currentQuestionIndex
                      ? "bg-primary"
                      : "bg-muted"
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="order-2 sm:order-3 w-full sm:w-auto">
            {currentQuestionIndex === parsedQuestions.length - 1 ? (
              <Button
                onClick={handleSubmitQuiz}
                size="sm"
                disabled={submitting || answeredCount !== parsedQuestions.length}
                className="w-full sm:w-auto"
              >
                {submitting ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Submitting...
                  </>
                ) : (
                  <>
                    Submit Quiz
                    <CheckCircle2 className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            ) : (
              <Button
                variant="default"
                onClick={handleNext}
                size="sm"
                className="w-full sm:w-auto"
              >
                Next
                <ChevronRight className="ml-2 h-4 w-4" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

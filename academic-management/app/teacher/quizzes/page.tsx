"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import {
  FileQuestion,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
  Calendar,
  X,
  Pencil,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface Quiz {
  id: string;
  title: string;
  questions: Question[];
  created_at: string;
}

export default function QuizzesPage() {
  const [title, setTitle] = useState("");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState<Quiz | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editQuestions, setEditQuestions] = useState<Question[]>([]);
  const [editLoading, setEditLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchQuizzes();
  }, []);

  const fetchQuizzes = async () => {
    setFetchLoading(true);
    try {
      const res = await fetch("/api/teacher/quiz");
      const data = await res.json();

      if (res.ok) {
        setQuizzes(data.quizzes || []);
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to fetch quizzes. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch quizzes",
        variant: "destructive",
      });
    } finally {
      setFetchLoading(false);
    }
  };

  const addQuestion = () => {
    setQuestions([
      ...questions,
      {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: 0,
      },
    ]);
  };

  const updateQuestion = (index: number, field: string, value: any) => {
    const updated = [...questions];
    if (field === "question") {
      updated[index].question = value;
    } else if (field === "option") {
      const [optIndex, optValue] = value;
      updated[index].options[optIndex] = optValue;
    } else if (field === "correctAnswer") {
      updated[index].correctAnswer = parseInt(value);
    }
    setQuestions(updated);
  };

  const removeQuestion = (index: number) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  // Edit question functions
  const addEditQuestion = () => {
    setEditQuestions([
      ...editQuestions,
      {
        question: "",
        options: ["", "", "", ""],
        correctAnswer: 0,
      },
    ]);
  };

  const updateEditQuestion = (index: number, field: string, value: any) => {
    const updated = [...editQuestions];
    if (field === "question") {
      updated[index].question = value;
    } else if (field === "option") {
      const [optIndex, optValue] = value;
      updated[index].options[optIndex] = optValue;
    } else if (field === "correctAnswer") {
      updated[index].correctAnswer = parseInt(value);
    }
    setEditQuestions(updated);
  };

  const removeEditQuestion = (index: number) => {
    setEditQuestions(editQuestions.filter((_, i) => i !== index));
  };

  const handleEditQuiz = (quiz: Quiz) => {
    // Normalize the questions data from database
    const normalizedQuestions: Question[] = Array.isArray(quiz.questions)
      ? quiz.questions.map((q: any) => {
          // Handle different question formats
          if (typeof q === "object" && q.question) {
            return {
              question: q.question || "",
              options: Array.isArray(q.options) ? q.options : ["", "", "", ""],
              correctAnswer: typeof q.correctAnswer === "number" ? q.correctAnswer : 0,
            };
          }
          return {
            question: "",
            options: ["", "", "", ""],
            correctAnswer: 0,
          };
        })
      : [];

    setEditingQuiz(quiz);
    setEditTitle(quiz.title);
    setEditQuestions(normalizedQuestions);
    setIsEditDialogOpen(true);
  };

  const handleUpdateQuiz = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingQuiz) return;

    if (!editTitle.trim()) {
      toast({
        title: "Error",
        description: "Quiz title is required",
        variant: "destructive",
      });
      return;
    }

    if (editQuestions.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one question",
        variant: "destructive",
      });
      return;
    }

    // Validate questions
    for (let i = 0; i < editQuestions.length; i++) {
      const q = editQuestions[i];
      if (!q.question.trim()) {
        toast({
          title: "Error",
          description: `Question ${i + 1} text is required`,
          variant: "destructive",
        });
        return;
      }
      if (q.options.filter((opt) => opt.trim()).length < 2) {
        toast({
          title: "Error",
          description: `Question ${i + 1} needs at least 2 options`,
          variant: "destructive",
        });
        return;
      }
    }

    setEditLoading(true);

    try {
      const res = await fetch("/api/teacher/quiz", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingQuiz.id,
          title: editTitle,
          questions: editQuestions,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setEditingQuiz(null);
        setEditTitle("");
        setEditQuestions([]);
        setIsEditDialogOpen(false);
        toast({
          title: "Success",
          description: "Quiz updated successfully!",
        });
        fetchQuizzes();
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to update quiz. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update quiz",
        variant: "destructive",
      });
    } finally {
      setEditLoading(false);
    }
  };

  const handleAddQuiz = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Quiz title is required",
        variant: "destructive",
      });
      return;
    }

    if (questions.length === 0) {
      toast({
        title: "Error",
        description: "Please add at least one question",
        variant: "destructive",
      });
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.question.trim()) {
        toast({
          title: "Error",
          description: `Question ${i + 1} text is required`,
          variant: "destructive",
        });
        return;
      }
      if (q.options.filter((opt) => opt.trim()).length < 2) {
        toast({
          title: "Error",
          description: `Question ${i + 1} needs at least 2 options`,
          variant: "destructive",
        });
        return;
      }
    }

    setLoading(true);

    try {
      const res = await fetch("/api/teacher/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, questions }),
      });

      const data = await res.json();

      if (res.ok) {
        setTitle("");
        setQuestions([]);
        setIsDialogOpen(false);
        toast({
          title: "Success",
          description: "Quiz created successfully!",
        });
        fetchQuizzes();
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to create quiz. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create quiz",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteQuiz = async (quizId: string, quizTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${quizTitle}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/teacher/quiz?id=${quizId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: "Quiz deleted successfully",
        });
        fetchQuizzes();
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to delete quiz. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete quiz",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="flex">
      <Sidebar userRole="teacher" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">My Quizzes</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Create and manage quizzes for your students
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button
              onClick={fetchQuizzes}
              variant="outline"
              disabled={fetchLoading}
              className="w-full sm:w-auto shrink-0"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${fetchLoading ? "animate-spin" : ""}`}
              />
              Refresh
            </Button>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Quiz
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Quiz</DialogTitle>
                  <DialogDescription>
                    Add questions with multiple choice options
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddQuiz} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="quizTitle">Quiz Title</Label>
                    <Input
                      id="quizTitle"
                      placeholder="Midterm Exam - Chapter 1"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Questions</Label>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addQuestion}
                      >
                        <Plus className="mr-2 h-4 w-4" />
                        Add Question
                      </Button>
                    </div>

                    {questions.length === 0 ? (
                      <div className="text-center py-8 border rounded-lg">
                        <p className="text-muted-foreground text-sm">
                          No questions added. Click "Add Question" to start.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {questions.map((q, qIndex) => (
                          <Card key={qIndex}>
                            <CardHeader className="pb-3">
                              <div className="flex items-center justify-between">
                                <CardTitle className="text-sm">
                                  Question {qIndex + 1}
                                </CardTitle>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeQuestion(qIndex)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                              <div className="space-y-2">
                                <Label>Question Text</Label>
                                <Input
                                  placeholder="Enter your question..."
                                  value={q.question}
                                  onChange={(e) =>
                                    updateQuestion(
                                      qIndex,
                                      "question",
                                      e.target.value
                                    )
                                  }
                                  required
                                />
                              </div>

                              <div className="space-y-2">
                                <Label>Options</Label>
                                {q.options.map((option, optIndex) => (
                                  <div
                                    key={optIndex}
                                    className="flex items-center space-x-2"
                                  >
                                    <input
                                      type="radio"
                                      name={`correct-${qIndex}`}
                                      checked={q.correctAnswer === optIndex}
                                      onChange={() =>
                                        updateQuestion(
                                          qIndex,
                                          "correctAnswer",
                                          optIndex
                                        )
                                      }
                                      className="w-4 h-4"
                                    />
                                    <Input
                                      placeholder={`Option ${optIndex + 1}`}
                                      value={option}
                                      onChange={(e) =>
                                        updateQuestion(qIndex, "option", [
                                          optIndex,
                                          e.target.value,
                                        ])
                                      }
                                    />
                                  </div>
                                ))}
                                <p className="text-xs text-muted-foreground">
                                  Select the radio button for the correct answer
                                </p>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>

                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setIsDialogOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={loading}>
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating...
                        </>
                      ) : (
                        <>
                          <Plus className="mr-2 h-4 w-4" />
                          Create Quiz
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Quizzes
                </CardTitle>
                <FileQuestion className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{quizzes.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Quizzes created
                </p>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Questions
                </CardTitle>
                <FileQuestion className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {quizzes.reduce(
                    (sum, quiz) => sum + (quiz.questions?.length || 0),
                    0
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Questions across all quizzes
                </p>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <DataTable
            title={`All Quizzes (${quizzes.length})`}
            columns={[
              {
                key: "quiz",
                label: "Quiz",
                className: "min-w-[300px]",
                render: (quiz) => (
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileQuestion className="w-5 h-5 text-primary" />
                    </div>
                    <div className="flex flex-col">
                      <span className="font-semibold text-sm">
                        {quiz.title}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {Array.isArray(quiz.questions)
                          ? `${quiz.questions.length} questions`
                          : "0 questions"}
                      </span>
                    </div>
                  </div>
                ),
              },
              {
                key: "questions",
                label: "Questions",
                className: "w-[120px]",
                render: (quiz) => (
                  <span className="text-sm font-medium">
                    {Array.isArray(quiz.questions)
                      ? quiz.questions.length
                      : 0}
                  </span>
                ),
              },
              {
                key: "created_at",
                label: "Created At",
                className: "w-[180px]",
                render: (quiz) => (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {new Date(quiz.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ),
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[150px] text-right",
                render: (quiz) => (
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditQuiz(quiz)}
                      className="text-primary hover:text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteQuiz(quiz.id, quiz.title)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={quizzes}
            loading={fetchLoading}
            emptyMessage="No quizzes created yet"
            emptyIcon={
              <FileQuestion className="w-12 h-12 text-muted-foreground" />
            }
          />
        </motion.div>

        {/* Edit Quiz Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Quiz</DialogTitle>
              <DialogDescription>
                Update the quiz title and questions
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateQuiz} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="edit-quizTitle">Quiz Title</Label>
                <Input
                  id="edit-quizTitle"
                  placeholder="Midterm Exam - Chapter 1"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Questions</Label>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addEditQuestion}
                  >
                    <Plus className="mr-2 h-4 w-4" />
                    Add Question
                  </Button>
                </div>

                {editQuestions.length === 0 ? (
                  <div className="text-center py-8 border rounded-lg">
                    <p className="text-muted-foreground text-sm">
                      No questions added. Click "Add Question" to start.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {editQuestions.map((q, qIndex) => (
                      <Card key={qIndex}>
                        <CardHeader className="pb-3">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-sm">
                              Question {qIndex + 1}
                            </CardTitle>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              onClick={() => removeEditQuestion(qIndex)}
                              className="text-destructive hover:text-destructive"
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-2">
                            <Label>Question Text</Label>
                            <Input
                              placeholder="Enter your question..."
                              value={q.question}
                              onChange={(e) =>
                                updateEditQuestion(
                                  qIndex,
                                  "question",
                                  e.target.value
                                )
                              }
                              required
                            />
                          </div>

                          <div className="space-y-2">
                            <Label>Options</Label>
                            {q.options.map((option, optIndex) => (
                              <div
                                key={optIndex}
                                className="flex items-center space-x-2"
                              >
                                <input
                                  type="radio"
                                  name={`edit-correct-${qIndex}`}
                                  checked={q.correctAnswer === optIndex}
                                  onChange={() =>
                                    updateEditQuestion(
                                      qIndex,
                                      "correctAnswer",
                                      optIndex
                                    )
                                  }
                                  className="w-4 h-4"
                                />
                                <Input
                                  placeholder={`Option ${optIndex + 1}`}
                                  value={option}
                                  onChange={(e) =>
                                    updateEditQuestion(qIndex, "option", [
                                      optIndex,
                                      e.target.value,
                                    ])
                                  }
                                  required
                                />
                              </div>
                            ))}
                            <p className="text-xs text-muted-foreground">
                              Select the radio button for the correct answer
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    setIsEditDialogOpen(false);
                    setEditingQuiz(null);
                    setEditTitle("");
                    setEditQuestions([]);
                  }}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={editLoading}>
                  {editLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Pencil className="mr-2 h-4 w-4" />
                      Update Quiz
                    </>
                  )}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

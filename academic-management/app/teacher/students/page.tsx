"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import { Trash2, RefreshCw, UserPlus, Loader2, Calendar } from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";

interface Student {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export default function StudentsPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [students, setStudents] = useState<Student[]>([]);
  const [fetchLoading, setFetchLoading] = useState(true);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setFetchLoading(true);
    try {
      const res = await fetch("/api/teacher/students");
      const data = await res.json();

      if (res.ok) {
        setStudents(data.students || []);
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch students",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch students",
        variant: "destructive",
      });
    } finally {
      setFetchLoading(false);
    }
  };

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/teacher/student", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, full_name: fullName, password }),
      });

      const data = await res.json();

      if (res.ok) {
        setEmail("");
        setFullName("");
        setPassword("");
        toast({
          title: "Success",
          description: "Student created successfully!",
        });
        fetchStudents(); // Refresh the list
        router.refresh();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to create student",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create student",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteStudent = async (
    studentId: string,
    studentEmail: string
  ) => {
    if (!confirm(`Are you sure you want to delete ${studentEmail}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/teacher/student?id=${studentId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: "Student deleted successfully",
        });
        fetchStudents(); // Refresh the list
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to delete student",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete student",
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
            <h1 className="text-2xl sm:text-3xl font-bold">Manage Students</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Create and manage your student accounts
            </p>
          </div>
          <Button
            onClick={fetchStudents}
            variant="outline"
            disabled={fetchLoading}
            className="w-full sm:w-auto shrink-0"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${fetchLoading ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <UserPlus className="w-5 h-5" />
                  <span>Add New Student</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddStudent} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full Name</Label>
                    <Input
                      id="fullName"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john.doe@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full">
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add Student
                      </>
                    )}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Quick Stats
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <div className="text-2xl font-bold">{students.length}</div>
                    <p className="text-xs text-muted-foreground">
                      Total Students
                    </p>
                  </div>
                </div>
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
            title={`All Students (${students.length})`}
            columns={[
              {
                key: "student",
                label: "Student",
                className: "min-w-[200px]",
                render: (student) => (
                  <UserAvatar
                    name={student.full_name}
                    email={student.email}
                    variant="secondary"
                  />
                ),
              },
              {
                key: "created_at",
                label: "Created At",
                className: "w-[180px]",
                render: (student) => (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {new Date(student.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ),
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[100px] text-right",
                render: (student) => (
                  <div className="flex justify-end">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDeleteStudent(student.id, student.email)
                      }
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={students}
            loading={fetchLoading}
            emptyMessage="No students found"
            emptyIcon={<UserPlus className="w-12 h-12 text-muted-foreground" />}
          />
        </motion.div>
      </div>
    </div>
  );
}

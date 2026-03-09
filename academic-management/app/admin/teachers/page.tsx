"use client";

import type React from "react";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import {
  Loader2,
  RefreshCw,
  Trash2,
  UserPlus,
  Users,
  BookOpen,
  Calendar,
} from "lucide-react";
import { motion } from "framer-motion";

interface Teacher {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
  students_count: number;
  lessons_count: number;
}

export default function TeachersPage() {
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [fetchingTeachers, setFetchingTeachers] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  useEffect(() => {
    fetchTeachers();
  }, []);

  const fetchTeachers = async () => {
    setFetchingTeachers(true);
    try {
      const res = await fetch("/api/admin/teacher");
      const data = await res.json();

      if (res.ok) {
        setTeachers(data.teachers || []);
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch teachers",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch teachers",
        variant: "destructive",
      });
    } finally {
      setFetchingTeachers(false);
      setRefreshing(false);
    }
  };

  const handleAddTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      const res = await fetch("/api/admin/teacher", {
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
          description: "Teacher created successfully!",
        });
        fetchTeachers();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to create teacher",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to create teacher",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTeacher = async (teacherId: string, teacherName: string) => {
    if (!confirm(`Are you sure you want to delete ${teacherName}?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/teacher?id=${teacherId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: "Teacher deleted successfully",
        });
        fetchTeachers();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to delete teacher",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete teacher",
        variant: "destructive",
      });
    }
  };

  const handleRefresh = () => {
    setRefreshing(true);
    fetchTeachers();
  };

  return (
    <div className="flex">
      <Sidebar userRole="admin" />
      <div className="ml-0 lg:ml-64 flex-1 p-4 sm:p-6 lg:p-8 pt-16 lg:pt-8">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6 sm:mb-8"
        >
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold">Manage Teachers</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Create and manage teacher accounts
            </p>
          </div>
          <Button
            onClick={handleRefresh}
            variant="outline"
            disabled={fetchingTeachers || refreshing}
            className="w-full sm:w-auto shrink-0"
          >
            <RefreshCw
              className={`mr-2 h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </Button>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mb-4 sm:mb-6">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.4 }}
          >
            <Card>
              <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <UserPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Add New Teacher</span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                <form onSubmit={handleAddTeacher} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName" className="text-sm">Full Name</Label>
                    <Input
                      id="fullName"
                      placeholder="John Doe"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="text-sm sm:text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email" className="text-sm">Email</Label>
                    <Input
                      id="email"
                      type="email"
                      placeholder="john.doe@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="text-sm sm:text-base"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password" className="text-sm">Password</Label>
                    <Input
                      id="password"
                      type="password"
                      placeholder="Minimum 6 characters"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      className="text-sm sm:text-base"
                    />
                  </div>
                  <Button type="submit" disabled={loading} className="w-full text-sm sm:text-base">
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Adding...
                      </>
                    ) : (
                      <>
                        <UserPlus className="mr-2 h-4 w-4" />
                        Add Teacher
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
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 sm:px-6 pt-4 sm:pt-6">
                <CardTitle className="text-xs sm:text-sm font-medium">
                  Teachers ({teachers.length})
                </CardTitle>
              </CardHeader>
              <CardContent className="px-4 sm:px-6 pb-4 sm:pb-6">
                {fetchingTeachers ? (
                  <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
                    <Loader2 className="w-6 h-6 sm:w-8 sm:h-8 animate-spin text-primary" />
                    <p className="text-xs sm:text-sm text-muted-foreground">
                      Loading teachers...
                    </p>
                  </div>
                ) : teachers.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-[250px] sm:h-[300px] space-y-4">
                    <Users className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground" />
                    <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">No teachers found</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {teachers.slice(0, 5).map((teacher) => (
                      <div
                        key={teacher.id}
                        className="p-3 border rounded-lg flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium text-sm sm:text-base truncate">{teacher.full_name}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">
                            {teacher.email}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge variant="secondary" className="text-[10px] sm:text-xs">
                            {teacher.students_count} students
                          </Badge>
                          <Badge variant="outline" className="text-[10px] sm:text-xs">
                            {teacher.lessons_count} lessons
                          </Badge>
                        </div>
                      </div>
                    ))}
                    {teachers.length > 5 && (
                      <p className="text-xs sm:text-sm text-muted-foreground text-center pt-2">
                        +{teachers.length - 5} more teachers
                      </p>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </motion.div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <Card>
            <CardHeader className="px-4 sm:px-6 pt-4 sm:pt-6">
              <CardTitle className="text-base sm:text-lg">All Teachers</CardTitle>
            </CardHeader>
            <CardContent className="px-0 sm:px-6 pb-4 sm:pb-6">
              {fetchingTeachers ? (
                <div className="flex flex-col items-center justify-center h-[300px] sm:h-[400px] space-y-4">
                  <Loader2 className="w-10 h-10 sm:w-12 sm:h-12 animate-spin text-primary" />
                  <p className="text-xs sm:text-sm text-muted-foreground">Loading teachers...</p>
                </div>
              ) : teachers.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-[300px] sm:h-[400px] space-y-4">
                  <Users className="w-10 h-10 sm:w-12 sm:h-12 text-muted-foreground" />
                  <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">No teachers found</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs sm:text-sm">Name</TableHead>
                        <TableHead className="text-xs sm:text-sm hidden sm:table-cell">Email</TableHead>
                        <TableHead className="text-xs sm:text-sm">Students</TableHead>
                        <TableHead className="text-xs sm:text-sm hidden md:table-cell">Lessons</TableHead>
                        <TableHead className="text-xs sm:text-sm hidden lg:table-cell">Created</TableHead>
                        <TableHead className="text-right text-xs sm:text-sm">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {teachers.map((teacher) => (
                        <motion.tr
                          key={teacher.id}
                          initial={{ opacity: 0 }}
                          animate={{ opacity: 1 }}
                          transition={{ duration: 0.2 }}
                          className="text-xs sm:text-sm"
                        >
                          <TableCell className="font-medium">
                            <div className="flex flex-col">
                              <span>{teacher.full_name}</span>
                              <span className="text-[10px] sm:text-xs text-muted-foreground sm:hidden">{teacher.email}</span>
                            </div>
                          </TableCell>
                          <TableCell className="hidden sm:table-cell">{teacher.email}</TableCell>
                          <TableCell>
                            <Badge variant="secondary" className="text-[10px] sm:text-xs">
                              <Users className="w-3 h-3 mr-1" />
                              {teacher.students_count}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden md:table-cell">
                            <Badge variant="outline" className="text-[10px] sm:text-xs">
                              <BookOpen className="w-3 h-3 mr-1" />
                              {teacher.lessons_count}
                            </Badge>
                          </TableCell>
                          <TableCell className="hidden lg:table-cell">
                            <div className="flex items-center space-x-2 text-xs sm:text-sm text-muted-foreground">
                              <Calendar className="w-3 h-3 sm:w-4 sm:h-4" />
                              <span>
                                {new Date(teacher.created_at).toLocaleDateString()}
                              </span>
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() =>
                                handleDeleteTeacher(
                                  teacher.id,
                                  teacher.full_name
                                )
                              }
                              className="text-destructive hover:text-destructive h-8 w-8 p-0"
                            >
                              <Trash2 className="h-3 w-3 sm:h-4 sm:w-4" />
                            </Button>
                          </TableCell>
                        </motion.tr>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </div>
  );
}

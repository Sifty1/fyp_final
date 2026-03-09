"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import { Loader2, FileText, Download, RefreshCw } from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";

interface Student {
  id: string;
  full_name: string;
  email: string;
  created_at: string;
}

export default function ReportsPage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchStudents();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/teacher/students");
      const data = await res.json();

      if (res.ok) {
        setStudents(data.students || []);
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to fetch students. Please try again."),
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
      setLoading(false);
    }
  };

  const handleDownloadReport = async (studentId: string) => {
    setDownloadingId(studentId);
    try {
      const res = await fetch(`/api/teacher/student/${studentId}/report`);
      const data = await res.json();

      if (res.ok) {
        // Dynamically import jsPDF
        const { generateStudentReportPDF } = await import(
          "@/lib/utils/pdf-generator"
        );

        // Generate PDF
        generateStudentReportPDF(data);

        toast({
          title: "Success",
          description: "PDF report downloaded successfully",
        });
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to generate report. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error generating PDF:", error);
      toast({
        title: "Error",
        description: "Failed to generate PDF report",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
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
            <h1 className="text-2xl sm:text-3xl font-bold">Student Reports</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Generate and download student performance reports
            </p>
          </div>
          <Button onClick={fetchStudents} variant="outline" disabled={loading} className="w-full sm:w-auto shrink-0">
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
                key: "actions",
                label: "Actions",
                className: "w-[150px] text-right",
                render: (student) => (
                  <div className="flex justify-end">
                    <Button
                      onClick={() => handleDownloadReport(student.id)}
                      size="sm"
                      disabled={downloadingId === student.id}
                    >
                      {downloadingId === student.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Generating...
                        </>
                      ) : (
                        <>
                          <Download className="mr-2 h-4 w-4" />
                          Download Report
                        </>
                      )}
                    </Button>
                  </div>
                ),
              },
            ]}
            data={students}
            loading={loading}
            emptyMessage="No students found"
            emptyIcon={<FileText className="w-12 h-12 text-muted-foreground" />}
          />
        </motion.div>
      </div>
    </div>
  );
}

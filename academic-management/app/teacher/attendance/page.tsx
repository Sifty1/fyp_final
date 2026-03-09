"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sidebar } from "@/components/sidebar";
import { useToast } from "@/hooks/use-toast";
import {
  QrCode,
  UserCheck,
  Calendar,
  Loader2,
  RefreshCw,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { QRCodeSVG } from "qrcode.react";

interface Student {
  id: string;
  full_name: string;
  email: string;
}

interface AttendanceRecord {
  id: string;
  student_id: string;
  student_name: string;
  student_email: string;
  date: string;
  status: string;
  method: string;
  created_at: string;
}

export default function AttendancePage() {
  const [students, setStudents] = useState<Student[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [qrSessionId, setQrSessionId] = useState("");
  const [loading, setLoading] = useState(true);
  const [recordsLoading, setRecordsLoading] = useState(true);
  const [isQRDialogOpen, setIsQRDialogOpen] = useState(false);
  const [markingAttendance, setMarkingAttendance] = useState<{
    studentId: string;
    status: string;
  } | null>(null);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const { toast } = useToast();

  // Get attendance records for selected date
  const selectedDateRecords = records.filter(
    (record) => record.date === selectedDate
  );

  // Create a map of student_id -> attendance record for the selected date
  const attendanceMap = new Map<string, AttendanceRecord>();
  selectedDateRecords.forEach((record) => {
    attendanceMap.set(record.student_id, record);
  });

  // Calculate stats for selected date
  const dateStats = {
    present: selectedDateRecords.filter((r) => r.status === "present").length,
    absent: selectedDateRecords.filter((r) => r.status === "absent").length,
    late: selectedDateRecords.filter((r) => r.status === "late").length,
    excused: selectedDateRecords.filter((r) => r.status === "excused").length,
    total: selectedDateRecords.length,
  };

  useEffect(() => {
    fetchStudents();
    fetchAttendanceRecords();
  }, []);

  useEffect(() => {
    // Refresh records when date changes to check if students already attended
    fetchAttendanceRecords();
    // Clear QR session when date changes since QR code is date-specific
    setQrSessionId("");
  }, [selectedDate]);

  const fetchStudents = async () => {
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

  const fetchAttendanceRecords = async () => {
    setRecordsLoading(true);
    try {
      const res = await fetch("/api/teacher/attendance");
      const data = await res.json();

      if (res.ok) {
        setRecords(data.records || []);
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to fetch attendance records. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch attendance records",
        variant: "destructive",
      });
    } finally {
      setRecordsLoading(false);
    }
  };

  const handleGenerateQR = async () => {
    try {
      const res = await fetch("/api/teacher/attendance/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          date: selectedDate,
        }),
      });
      const data = await res.json();

      if (res.ok) {
        setQrSessionId(data.sessionId);
        setIsQRDialogOpen(true);
        toast({
          title: "Success",
          description: "QR code generated successfully",
        });
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to generate QR code. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to generate QR code",
        variant: "destructive",
      });
    }
  };

  const handleManualAttendance = async (studentId: string, status: string) => {
    setMarkingAttendance({ studentId, status });
    try {
      const res = await fetch("/api/teacher/attendance/manual", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_id: studentId,
          date: selectedDate,
          status,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: `Attendance marked as ${status}`,
        });
        fetchAttendanceRecords();
      } else {
        toast({
          title: "Error",
          description: (data.error?.trim() || "Failed to mark attendance. Please try again."),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to mark attendance",
        variant: "destructive",
      });
    } finally {
      setMarkingAttendance(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status.toLowerCase()) {
      case "present":
        return (
          <Badge className="bg-green-600 text-white">
            <CheckCircle2 className="w-3 h-3 mr-1" />
            Present
          </Badge>
        );
      case "absent":
        return (
          <Badge variant="destructive" className="text-white">
            <XCircle className="w-3 h-3 mr-1" />
            Absent
          </Badge>
        );
      case "late":
        return (
          <Badge className="bg-yellow-600 text-white">
            <Clock className="w-3 h-3 mr-1" />
            Late
          </Badge>
        );
      case "excused":
        return (
          <Badge variant="secondary">
            <FileText className="w-3 h-3 mr-1" />
            Excused
          </Badge>
        );
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getMethodBadge = (method: string) => {
    return method === "qr" ? (
      <Badge variant="outline" className="flex items-center w-fit">
        <QrCode className="w-3 h-3 mr-1" />
        QR Code
      </Badge>
    ) : (
      <Badge variant="outline" className="flex items-center w-fit">
        <UserCheck className="w-3 h-3 mr-1" />
        Manual
      </Badge>
    );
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
            <h1 className="text-2xl sm:text-3xl font-bold">Attendance</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Manage student attendance with QR codes or manual entry
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button
              onClick={fetchAttendanceRecords}
              variant="outline"
              disabled={recordsLoading}
              className="w-full sm:w-auto shrink-0"
            >
              <RefreshCw
                className={`mr-2 h-4 w-4 ${
                  recordsLoading ? "animate-spin" : ""
                }`}
              />
              Refresh
            </Button>
            <Button onClick={handleGenerateQR} className="w-full sm:w-auto shrink-0">
              <QrCode className="mr-2 h-4 w-4" />
              Generate QR Code
            </Button>
          </div>
        </motion.div>

        {/* Manual Attendance Card - Full Width */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mb-4 sm:mb-6 min-w-0 w-full"
        >
          <Card className="overflow-hidden w-full max-w-full">
            <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4">
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span>Mark Attendance Manually</span>
                </CardTitle>
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4">
                  <div className="space-y-1 w-full sm:w-auto">
                    <label className="text-xs sm:text-sm font-medium text-muted-foreground">
                      Select Date
                    </label>
                    <input
                      type="date"
                      value={selectedDate}
                      onChange={(e) => setSelectedDate(e.target.value)}
                      className="w-full sm:w-auto px-3 py-2 border rounded-md bg-background text-sm sm:text-base"
                    />
                  </div>
                  {qrSessionId && (
                    <div className="flex items-center gap-2 p-2 bg-primary/10 rounded-md">
                      <QrCode className="w-3 h-3 sm:w-4 sm:h-4 text-primary" />
                      <span className="text-xs sm:text-sm font-medium">QR Active</span>
                    </div>
                  )}
                </div>
              </div>
            </CardHeader>
            <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 space-y-4 overflow-hidden">
              {loading ? (
                <div className="flex items-center justify-center h-32">
                  <Loader2 className="w-8 h-8 animate-spin text-primary" />
                </div>
              ) : (
                <div className="space-y-2 max-h-[500px] overflow-y-auto overflow-x-hidden">
                  {students.map((student) => {
                    const existingRecord = attendanceMap.get(student.id);
                    const hasAttended = !!existingRecord;
                    const isProcessingPresent =
                      markingAttendance?.studentId === student.id &&
                      markingAttendance?.status === "present";
                    const isProcessingAbsent =
                      markingAttendance?.studentId === student.id &&
                      markingAttendance?.status === "absent";
                    const isProcessingLate =
                      markingAttendance?.studentId === student.id &&
                      markingAttendance?.status === "late";
                    const isProcessingExcused =
                      markingAttendance?.studentId === student.id &&
                      markingAttendance?.status === "excused";
                    const isProcessingAny =
                      markingAttendance?.studentId === student.id;

                    return (
                      <div
                        key={student.id}
                        className={`flex flex-col sm:flex-row sm:justify-between sm:items-center gap-3 p-3 sm:p-4 border rounded-md transition-colors ${
                          hasAttended
                            ? "bg-muted/50 border-primary/20"
                            : "hover:bg-muted/30"
                        }`}
                      >
                        <div className="flex items-center gap-2 sm:gap-3 flex-1 min-w-0">
                          <UserAvatar
                            name={student.full_name}
                            email={student.email}
                            variant="primary"
                          />
                          {hasAttended && (
                            <div className="flex items-center gap-2 flex-wrap">
                              {getStatusBadge(existingRecord.status)}
                              <span className="text-[10px] sm:text-xs text-muted-foreground">
                                Already marked
                              </span>
                            </div>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2 w-full sm:w-auto shrink-0">
                          <Button
                            size="sm"
                            onClick={() =>
                              handleManualAttendance(student.id, "present")
                            }
                            disabled={hasAttended || isProcessingAny}
                            className="bg-green-600 hover:bg-green-700 text-white disabled:opacity-50 text-xs sm:text-sm flex-1 sm:flex-none min-w-[70px] sm:min-w-0"
                          >
                            {isProcessingPresent ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Present"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              handleManualAttendance(student.id, "absent")
                            }
                            disabled={hasAttended || isProcessingAny}
                            variant="destructive"
                            className="disabled:opacity-50 text-xs sm:text-sm flex-1 sm:flex-none min-w-[70px] sm:min-w-0"
                          >
                            {isProcessingAbsent ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Absent"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              handleManualAttendance(student.id, "late")
                            }
                            disabled={hasAttended || isProcessingAny}
                            className="bg-yellow-600 hover:bg-yellow-700 text-white disabled:opacity-50 text-xs sm:text-sm flex-1 sm:flex-none min-w-[70px] sm:min-w-0"
                          >
                            {isProcessingLate ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Late"
                            )}
                          </Button>
                          <Button
                            size="sm"
                            onClick={() =>
                              handleManualAttendance(student.id, "excused")
                            }
                            disabled={hasAttended || isProcessingAny}
                            variant="secondary"
                            className="disabled:opacity-50 text-xs sm:text-sm flex-1 sm:flex-none min-w-[70px] sm:min-w-0"
                          >
                            {isProcessingExcused ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              "Excused"
                            )}
                          </Button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Stats and QR Code Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 mb-4 sm:mb-6">
          {/* Attendance Stats for Selected Date */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.1 }}
            className="lg:col-span-2 min-w-0 w-full"
          >
            <Card className="overflow-hidden w-full max-w-full">
              <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
                <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                  <Calendar className="w-4 h-4 sm:w-5 sm:h-5" />
                  <span className="truncate">
                    Attendance Summary -{" "}
                    {new Date(selectedDate).toLocaleDateString()}
                  </span>
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 overflow-hidden max-w-full">
                <DataTable
                  title=""
                  columns={[
                    {
                      key: "status",
                      label: "Status",
                      className: "w-[150px]",
                      render: (_, index) => {
                        const stats = [
                          {
                            label: "Present",
                            value: dateStats.present,
                            color: "green",
                          },
                          {
                            label: "Absent",
                            value: dateStats.absent,
                            color: "red",
                          },
                          {
                            label: "Late",
                            value: dateStats.late,
                            color: "yellow",
                          },
                          {
                            label: "Excused",
                            value: dateStats.excused,
                            color: "gray",
                          },
                        ];
                        const stat = stats[index];
                        return (
                          <div className="flex items-center gap-2">
                            {stat.color === "green" && (
                              <CheckCircle2 className="w-4 h-4 text-green-600" />
                            )}
                            {stat.color === "red" && (
                              <XCircle className="w-4 h-4 text-red-600" />
                            )}
                            {stat.color === "yellow" && (
                              <Clock className="w-4 h-4 text-yellow-600" />
                            )}
                            {stat.color === "gray" && (
                              <FileText className="w-4 h-4 text-muted-foreground" />
                            )}
                            <span className="font-medium">{stat.label}</span>
                          </div>
                        );
                      },
                    },
                    {
                      key: "count",
                      label: "Count",
                      className: "w-[100px]",
                      render: (_, index) => {
                        const stats = [
                          dateStats.present,
                          dateStats.absent,
                          dateStats.late,
                          dateStats.excused,
                        ];
                        return (
                          <Badge variant="outline" className="font-semibold">
                            {stats[index]}
                          </Badge>
                        );
                      },
                    },
                    {
                      key: "percentage",
                      label: "Percentage",
                      className: "w-[150px]",
                      render: (_, index) => {
                        const stats = [
                          dateStats.present,
                          dateStats.absent,
                          dateStats.late,
                          dateStats.excused,
                        ];
                        const total = students.length;
                        const percentage =
                          total > 0
                            ? ((stats[index] / total) * 100).toFixed(1)
                            : "0.0";
                        return (
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-muted rounded-full h-2">
                              <div
                                className="bg-primary h-2 rounded-full"
                                style={{ width: `${percentage}%` }}
                              />
                            </div>
                            <span className="text-sm text-muted-foreground min-w-[45px]">
                              {percentage}%
                            </span>
                          </div>
                        );
                      },
                    },
                  ]}
                  data={[
                    { id: "present" },
                    { id: "absent" },
                    { id: "late" },
                    { id: "excused" },
                  ]}
                  loading={false}
                  emptyMessage=""
                />
                <div className="mt-4 pt-4 border-t space-y-2">
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs sm:text-sm font-medium">Total Students</span>
                    <Badge variant="secondary" className="text-xs sm:text-sm px-2 sm:px-3 py-1">
                      {students.length}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center gap-2">
                    <span className="text-xs sm:text-sm font-medium">Marked</span>
                    <Badge variant="default" className="text-xs sm:text-sm px-2 sm:px-3 py-1">
                      {dateStats.total} / {students.length}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* QR Code Card */}
          {qrSessionId ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="min-w-0 w-full"
            >
              <Card className="overflow-hidden w-full max-w-full">
                <CardHeader className="px-3 sm:px-6 pt-3 sm:pt-6">
                  <CardTitle className="flex items-center space-x-2 text-base sm:text-lg">
                    <QrCode className="w-4 h-4 sm:w-5 sm:h-5" />
                    <span>QR Code Session</span>
                  </CardTitle>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    For {new Date(selectedDate).toLocaleDateString()}
                  </p>
                </CardHeader>
                <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 flex flex-col items-center space-y-4 overflow-hidden max-w-full">
                  <div className="p-3 sm:p-4 bg-white rounded-lg w-full max-w-full flex justify-center">
                    <QRCodeSVG value={qrSessionId} size={160} className="sm:w-[180px] sm:h-[180px]" />
                  </div>
                  <div className="text-center w-full max-w-full min-w-0">
                    <p className="text-xs sm:text-sm text-muted-foreground mb-2">
                      Session ID
                    </p>
                    <p className="font-mono text-[10px] sm:text-xs bg-muted p-2 rounded break-all overflow-wrap-anywhere">
                      {qrSessionId}
                    </p>
                    <p className="text-[10px] sm:text-xs text-muted-foreground mt-2">
                      Date: {new Date(selectedDate).toLocaleDateString()}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className="min-w-0 w-full"
            >
              <Card className="overflow-hidden w-full max-w-full">
                <CardContent className="px-3 sm:px-6 pb-3 sm:pb-6 flex flex-col items-center justify-center min-h-[200px] sm:min-h-[250px] space-y-4">
                  <QrCode className="w-12 h-12 sm:w-16 sm:h-16 text-muted-foreground" />
                  <p className="text-xs sm:text-sm text-muted-foreground text-center px-4">
                    Generate QR code for students to scan and mark attendance
                  </p>
                </CardContent>
              </Card>
            </motion.div>
          )}
        </div>

        {/* Attendance Records Table for Selected Date */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="min-w-0 w-full"
        >
          <DataTable
            title={
              <span className="text-sm sm:text-base">
                Attendance Records for {new Date(
                  selectedDate
                ).toLocaleDateString()} ({selectedDateRecords.length})
              </span>
            }
            columns={[
              {
                key: "student",
                label: "Student",
                className: "min-w-[200px]",
                render: (record) => (
                  <UserAvatar
                    name={record.student_name}
                    email={record.student_email}
                    variant="secondary"
                  />
                ),
              },
              {
                key: "date",
                label: "Date",
                className: "w-[150px]",
                render: (record) => (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {new Date(record.date).toLocaleDateString()}
                    </span>
                  </div>
                ),
              },
              {
                key: "status",
                label: "Status",
                className: "w-[130px]",
                render: (record) => getStatusBadge(record.status),
              },
              {
                key: "method",
                label: "Method",
                className: "w-[120px]",
                render: (record) => getMethodBadge(record.method),
              },
              {
                key: "created_at",
                label: "Recorded At",
                className: "w-[180px]",
                render: (record) => (
                  <div className="flex flex-col text-sm">
                    <span className="text-muted-foreground">
                      {new Date(record.created_at).toLocaleDateString()}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(record.created_at).toLocaleTimeString()}
                    </span>
                  </div>
                ),
              },
            ]}
            data={selectedDateRecords}
            loading={recordsLoading}
            emptyMessage={`No attendance records found for ${new Date(
              selectedDate
            ).toLocaleDateString()}`}
            emptyIcon={
              <UserCheck className="w-12 h-12 text-muted-foreground" />
            }
          />
        </motion.div>

        {/* QR Code Dialog */}
        <Dialog open={isQRDialogOpen} onOpenChange={setIsQRDialogOpen}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>QR Code Generated</DialogTitle>
              <DialogDescription>
                Students can scan this QR code to mark their attendance for{" "}
                {new Date(selectedDate).toLocaleDateString()}
              </DialogDescription>
            </DialogHeader>
            {qrSessionId && (
              <div className="flex flex-col items-center space-y-4 py-4">
                <div className="p-4 bg-white rounded-lg">
                  <QRCodeSVG value={qrSessionId} size={250} />
                </div>
                <div className="text-center w-full">
                  <p className="text-sm text-muted-foreground mb-2">
                    Session ID
                  </p>
                  <p className="font-mono text-xs bg-muted p-3 rounded break-all">
                    {qrSessionId}
                  </p>
                  <p className="text-xs text-muted-foreground mt-3">
                    Date: {new Date(selectedDate).toLocaleDateString()}
                  </p>
                </div>
              </div>
            )}
            <DialogFooter>
              <Button onClick={() => setIsQRDialogOpen(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

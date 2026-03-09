import { jsPDF } from "jspdf";

interface Student {
  full_name: string;
  email: string;
}

interface AttendanceRecord {
  date: string;
  status: string;
  method: string;
}

interface QuizAttempt {
  score: number;
  attempted_at: string;
  quizzes?: {
    title: string;
  };
}

interface ReportData {
  student: Student;
  attendance: AttendanceRecord[];
  quizzes: QuizAttempt[];
  teacherName?: string;
}

export function generateStudentReportPDF(data: ReportData): void {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  let yPosition = 30;
  const margin = 25;
  const contentWidth = pageWidth - 2 * margin;

  // Helper function to add a new page if needed
  const checkNewPage = (requiredHeight: number) => {
    if (yPosition + requiredHeight > pageHeight - 30) {
      doc.addPage();
      yPosition = 30;

      // Add simple header to new page
      doc.setFontSize(10);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(60, 60, 60);
      doc.text("STUDENT PERFORMANCE REPORT", margin, 20);
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.line(margin, 23, pageWidth - margin, 23);
    }
  };

  // Professional Header - Clean and Simple
  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(30, 30, 30);
  doc.text("STUDENT PERFORMANCE REPORT", margin, yPosition);

  yPosition += 8;

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120, 120, 120);
  doc.text(
    `Generated on ${new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })} • Report ID: ${new Date().getTime().toString().slice(-8)}`,
    margin,
    yPosition
  );

  yPosition += 12;

  // Divider line
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(margin, yPosition, pageWidth - margin, yPosition);

  yPosition += 15;

  // Student Information Section - Clean Design
  checkNewPage(40);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 40, 40);
  doc.text("STUDENT INFORMATION", margin, yPosition);

  yPosition += 8;

  // Student info box with subtle border
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.rect(margin, yPosition, contentWidth, 32, "S");

  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);

  const infoY = yPosition + 10;

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Name:", margin + 5, infoY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(data.student.full_name, margin + 25, infoY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Email:", margin + 5, infoY + 8);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(data.student.email, margin + 25, infoY + 8);

  if (data.teacherName) {
    doc.setFont("helvetica", "bold");
    doc.setTextColor(80, 80, 80);
    doc.text("Teacher:", margin + 5, infoY + 16);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(0, 0, 0);
    doc.text(data.teacherName, margin + 30, infoY + 16);
  }

  yPosition += 40;

  // Statistics Section - Clean Grid
  checkNewPage(50);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 40, 40);
  doc.text("KEY METRICS", margin, yPosition);

  yPosition += 10;

  // Calculate statistics
  const presentCount = data.attendance.filter(
    (a) => a.status === "present"
  ).length;
  const absentCount = data.attendance.filter(
    (a) => a.status === "absent"
  ).length;
  const lateCount = data.attendance.filter((a) => a.status === "late").length;
  const excusedCount = data.attendance.filter(
    (a) => a.status === "excused"
  ).length;
  const avgScore =
    data.quizzes.length > 0
      ? (
          data.quizzes.reduce((sum, q) => sum + (Number(q.score) || 0), 0) /
          data.quizzes.length
        ).toFixed(1)
      : "0";

  const stats = [
    { label: "Total Attendance", value: data.attendance.length.toString() },
    { label: "Present", value: presentCount.toString() },
    { label: "Absent", value: absentCount.toString() },
    { label: "Late", value: lateCount.toString() },
    { label: "Excused", value: excusedCount.toString() },
    { label: "Quiz Attempts", value: data.quizzes.length.toString() },
    { label: "Average Score", value: `${avgScore}%` },
  ];

  const statBoxWidth = contentWidth / 4 - 3;
  const statBoxHeight = 18;
  const statsPerRow = 4;

  stats.forEach((stat, index) => {
    if (index > 0 && index % statsPerRow === 0) {
      yPosition += statBoxHeight + 3;
      checkNewPage(statBoxHeight + 3);
    }

    const col = index % statsPerRow;
    const xPos = margin + col * (statBoxWidth + 4);

    // Box with border
    doc.setDrawColor(180, 180, 180);
    doc.setLineWidth(0.3);
    doc.setFillColor(250, 250, 250);
    doc.rect(xPos, yPosition, statBoxWidth, statBoxHeight, "FD");

    // Value
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(0, 0, 0);
    doc.text(stat.value, xPos + statBoxWidth / 2, yPosition + 8, {
      align: "center",
    });

    // Label
    doc.setFontSize(8);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(100, 100, 100);
    doc.text(stat.label, xPos + statBoxWidth / 2, yPosition + 14, {
      align: "center",
    });
  });

  yPosition += statBoxHeight + 15;

  // Attendance Records Section - Professional Table
  if (data.attendance.length > 0) {
    checkNewPage(50);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 40);
    doc.text("ATTENDANCE RECORDS", margin, yPosition);

    yPosition += 10;

    // Table Header
    doc.setFillColor(240, 240, 240);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.rect(margin, yPosition, contentWidth, 10, "FD");

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(60, 60, 60);

    doc.text("Date", margin + 5, yPosition + 7);
    doc.text("Status", margin + contentWidth * 0.35, yPosition + 7);
    doc.text("Method", margin + contentWidth * 0.65, yPosition + 7);
    doc.text("Details", margin + contentWidth * 0.85, yPosition + 7);

    yPosition += 12;

    // Table rows
    const attendanceToShow = data.attendance.slice(0, 25);
    attendanceToShow.forEach((record, index) => {
      checkNewPage(10);

      // Alternating row background
      if (index % 2 === 0) {
        doc.setFillColor(252, 252, 252);
        doc.rect(margin, yPosition, contentWidth, 9, "F");
      }

      // Row border
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);

      // Date
      const recordDate = new Date(record.date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      });
      doc.text(recordDate, margin + 5, yPosition + 6.5);

      // Status - Clean text, no colored badges
      const statusText =
        record.status.charAt(0).toUpperCase() + record.status.slice(1);
      doc.setFont("helvetica", "bold");
      doc.text(statusText, margin + contentWidth * 0.35, yPosition + 6.5);

      // Method
      doc.setFont("helvetica", "normal");
      const methodText = record.method === "qr" ? "QR Code" : "Manual";
      doc.text(methodText, margin + contentWidth * 0.65, yPosition + 6.5);

      // Additional info (empty for now, but space reserved)
      doc.text("—", margin + contentWidth * 0.85, yPosition + 6.5);

      yPosition += 9;
    });

    if (data.attendance.length > 25) {
      checkNewPage(8);
      doc.setFontSize(8);
      doc.setFont("helvetica", "italic");
      doc.setTextColor(120, 120, 120);
      doc.text(
        `Showing 25 of ${data.attendance.length} records`,
        margin + contentWidth / 2,
        yPosition + 5,
        { align: "center" }
      );
      yPosition += 10;
    }

    yPosition += 10;
  }

  // Quiz Performance Section - Professional Table
  if (data.quizzes.length > 0) {
    checkNewPage(50);

    doc.setFontSize(11);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(40, 40, 40);
    doc.text("QUIZ PERFORMANCE", margin, yPosition);

    yPosition += 10;

    // Table Header
    doc.setFillColor(240, 240, 240);
    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.5);
    doc.rect(margin, yPosition, contentWidth, 10, "FD");

    doc.setFontSize(9);
    doc.setFont("helvetica", "bold");
    doc.setTextColor(60, 60, 60);

    doc.text("Quiz Title", margin + 5, yPosition + 7);
    doc.text("Score", margin + contentWidth * 0.65, yPosition + 7);
    doc.text("Date", margin + contentWidth * 0.8, yPosition + 7);

    yPosition += 12;

    // Quiz rows
    data.quizzes.forEach((quiz, index) => {
      checkNewPage(10);

      // Alternating row background
      if (index % 2 === 0) {
        doc.setFillColor(252, 252, 252);
        doc.rect(margin, yPosition, contentWidth, 9, "F");
      }

      // Row border
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);

      doc.setFontSize(9);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(0, 0, 0);

      // Quiz title
      const quizTitle = (quiz.quizzes as any)?.title || `Quiz ${index + 1}`;
      const titleWidth = contentWidth * 0.6;
      const truncatedTitle =
        doc.getTextWidth(quizTitle) > titleWidth
          ? doc.splitTextToSize(quizTitle, titleWidth)[0] + "..."
          : quizTitle;
      doc.text(truncatedTitle, margin + 5, yPosition + 6.5);

      // Score
      const score = Number(quiz.score) || 0;
      doc.setFont("helvetica", "bold");
      doc.text(`${score}%`, margin + contentWidth * 0.65, yPosition + 6.5);

      // Date
      doc.setFont("helvetica", "normal");
      const attemptDate = new Date(quiz.attempted_at).toLocaleDateString(
        "en-US",
        {
          month: "short",
          day: "numeric",
          year: "numeric",
        }
      );
      doc.text(attemptDate, margin + contentWidth * 0.8, yPosition + 6.5);

      yPosition += 9;
    });

    yPosition += 10;
  }

  // Performance Summary Section - Clean Box
  checkNewPage(45);

  doc.setFontSize(11);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(40, 40, 40);
  doc.text("PERFORMANCE SUMMARY", margin, yPosition);

  yPosition += 10;

  // Summary box with border
  doc.setDrawColor(200, 200, 200);
  doc.setLineWidth(0.5);
  doc.setFillColor(250, 250, 250);
  doc.rect(margin, yPosition, contentWidth, 28, "FD");

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);

  const summaryY = yPosition + 10;

  const attendanceRate =
    data.attendance.length > 0
      ? ((presentCount / data.attendance.length) * 100).toFixed(1)
      : "0";

  const lateRate =
    data.attendance.length > 0
      ? ((lateCount / data.attendance.length) * 100).toFixed(1)
      : "0";

  const absentRate =
    data.attendance.length > 0
      ? ((absentCount / data.attendance.length) * 100).toFixed(1)
      : "0";

  const excusedRate =
    data.attendance.length > 0
      ? ((excusedCount / data.attendance.length) * 100).toFixed(1)
      : "0";

  // Summary metrics in two columns
  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Attendance Rate:", margin + 10, summaryY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`${attendanceRate}%`, margin + 70, summaryY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Late Rate:", margin + contentWidth / 2, summaryY);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`${lateRate}%`, margin + contentWidth / 2 + 35, summaryY);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Absent Rate:", margin + 10, summaryY + 7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`${absentRate}%`, margin + 70, summaryY + 7);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Excused Rate:", margin + contentWidth / 2, summaryY + 7);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`${excusedRate}%`, margin + contentWidth / 2 + 40, summaryY + 7);

  doc.setFont("helvetica", "bold");
  doc.setTextColor(80, 80, 80);
  doc.text("Average Quiz Score:", margin + 10, summaryY + 14);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(0, 0, 0);
  doc.text(`${avgScore}%`, margin + 85, summaryY + 14);

  yPosition += 35;

  // Professional Footer
  checkNewPage(25);

  // Divider line
  doc.setDrawColor(220, 220, 220);
  doc.setLineWidth(0.5);
  doc.line(margin, pageHeight - 25, pageWidth - margin, pageHeight - 25);

  doc.setFontSize(8);
  doc.setFont("helvetica", "italic");
  doc.setTextColor(140, 140, 140);

  const footerY = pageHeight - 15;

  // Left: System name
  doc.text("Academic Management System", margin, footerY);

  // Center: Generation date
  doc.text(
    new Date().toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    }),
    pageWidth / 2,
    footerY,
    { align: "center" }
  );

  // Right: Page number (if multi-page)
  const pageCount = doc.getNumberOfPages();
  if (pageCount > 1) {
    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.text(`Page ${i} of ${pageCount}`, pageWidth - margin, footerY, {
        align: "right",
      });
    }
  } else {
    doc.text("Page 1 of 1", pageWidth - margin, footerY, { align: "right" });
  }

  // Save the PDF
  const sanitizedName = data.student.full_name.replace(/[^a-zA-Z0-9]/g, "_");
  const fileName = `Student_Report_${sanitizedName}_${
    new Date().toISOString().split("T")[0]
  }.pdf`;
  doc.save(fileName);
}

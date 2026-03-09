"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Sidebar } from "@/components/sidebar";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useOfflineLessons } from "@/lib/hooks/useOfflineLessons";
import {
  Loader2,
  BookOpen,
  Download,
  RefreshCw,
  FileText,
  Eye,
  Image as ImageIcon,
  Video,
  File,
  ExternalLink,
  Wifi,
  WifiOff,
} from "lucide-react";
import { motion } from "framer-motion";
import { DataTable } from "@/components/data-table";
import { UserAvatar } from "@/components/user-avatar";
import { jsPDF } from "jspdf";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

interface LessonAttachment {
  url?: string;
  name?: string;
  type?: string;
}

type LessonAttachmentType = string | LessonAttachment;

interface Lesson {
  id: string;
  title: string;
  content: string;
  attachments: LessonAttachmentType[];
  created_at: string;
  profiles: {
    id: string;
    full_name: string;
    email: string;
  };
}

export default function StudentLessonsPage() {
  const { lessons, loading, error, isOnline, isOffline, refetch } =
    useOfflineLessons();
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [viewLesson, setViewLesson] = useState<Lesson | null>(null);
  const [viewOpen, setViewOpen] = useState(false);
  const { toast } = useToast();

  const fetchLessons = async () => {
    try {
      await refetch();
    } catch (err) {
      toast({
        title: "Error",
        description:
          err instanceof Error ? err.message : "Failed to fetch lessons",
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

  const handleViewLesson = (lesson: Lesson) => {
    setViewLesson(lesson);
    setViewOpen(true);
  };

  const handleDownloadLesson = async (lesson: Lesson) => {
    setDownloadingId(lesson.id);
    try {
      // Generate PDF for lesson
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      const margin = 20;
      const contentWidth = pageWidth - 2 * margin;
      let yPosition = 30;

      // Header
      doc.setFontSize(18);
      doc.setFont("helvetica", "bold");
      doc.setTextColor(30, 30, 30);
      doc.text(lesson.title, margin, yPosition);

      yPosition += 10;

      doc.setFontSize(10);
      doc.setFont("helvetica", "normal");
      doc.setTextColor(120, 120, 120);
      doc.text(
        `Teacher: ${lesson.profiles?.full_name || "Unknown"}`,
        margin,
        yPosition
      );

      yPosition += 8;
      doc.text(
        `Date: ${new Date(lesson.created_at).toLocaleDateString()}`,
        margin,
        yPosition
      );

      yPosition += 15;

      // Divider
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.5);
      doc.line(margin, yPosition, pageWidth - margin, yPosition);

      yPosition += 15;

      // Content
      doc.setFontSize(11);
      doc.setTextColor(0, 0, 0);
      doc.setFont("helvetica", "normal");

      if (lesson.content && lesson.content.trim()) {
        const contentLines = doc.splitTextToSize(lesson.content, contentWidth);
        contentLines.forEach((line: string) => {
          if (yPosition > pageHeight - 50) {
            doc.addPage();
            yPosition = 20;
          }
          doc.text(line, margin, yPosition);
          yPosition += 7;
        });
      }

      // Attachments Section
      if (lesson.attachments && lesson.attachments.length > 0) {
        // Add spacing before attachments section
        if (yPosition > pageHeight - 60) {
          doc.addPage();
          yPosition = 20;
        } else {
          yPosition += 10;
        }

        // Divider before attachments
        doc.setDrawColor(220, 220, 220);
        doc.setLineWidth(0.5);
        doc.line(margin, yPosition, pageWidth - margin, yPosition);
        yPosition += 10;

        // Attachments Header
        doc.setFontSize(12);
        doc.setFont("helvetica", "bold");
        doc.setTextColor(30, 30, 30);
        doc.text("Attachments", margin, yPosition);
        yPosition += 10;

        // List attachments
        doc.setFontSize(10);
        doc.setFont("helvetica", "normal");
        doc.setTextColor(0, 0, 0);

        lesson.attachments.forEach((att, index) => {
          const url = typeof att === "string" ? att : att.url || "";
          const name =
            typeof att === "string"
              ? url.split("/").pop() || `Attachment ${index + 1}`
              : att.name || `Attachment ${index + 1}`;
          const type =
            typeof att === "string"
              ? url.includes("video")
                ? "Video"
                : url.includes("image")
                ? "Image"
                : "Document"
              : att.type?.startsWith("image")
              ? "Image"
              : att.type?.startsWith("video")
              ? "Video"
              : "Document";

          // Check if we need a new page
          if (yPosition > pageHeight - 40) {
            doc.addPage();
            yPosition = 20;
          }

          // Attachment number and type
          doc.setFontSize(9);
          doc.setTextColor(100, 100, 100);
          doc.text(`${index + 1}. [${type}]`, margin, yPosition);
          yPosition += 6;

          // Attachment name as clickable link
          doc.setFontSize(10);
          doc.setTextColor(0, 102, 204); // Blue color for links

          // Truncate name if too long
          const maxNameWidth = contentWidth - 10;
          const truncatedName = doc.splitTextToSize(name, maxNameWidth);
          const nameText = truncatedName[0];
          const textWidth = doc.getTextWidth(nameText);
          const textHeight = 6; // Approximate line height

          // Draw the text
          doc.setFont("helvetica", "underline");
          doc.text(nameText, margin + 5, yPosition);

          // Add clickable link
          doc.link(margin + 5, yPosition - textHeight, textWidth, textHeight, {
            url,
          });

          yPosition += 6;

          // URL text (smaller, gray)
          doc.setFontSize(8);
          doc.setFont("helvetica", "normal");
          doc.setTextColor(150, 150, 150);

          // Truncate URL if too long for display
          const displayUrl =
            url.length > 80 ? url.substring(0, 77) + "..." : url;
          const urlLines = doc.splitTextToSize(displayUrl, contentWidth - 10);
          urlLines.forEach((line: string) => {
            if (yPosition > pageHeight - 30) {
              doc.addPage();
              yPosition = 20;
            }
            doc.text(line, margin + 5, yPosition);
            yPosition += 5;
          });

          yPosition += 4; // Extra spacing between attachments
        });

        // Reset text color
        doc.setTextColor(0, 0, 0);
      }

      // Footer
      const pageCount = doc.getNumberOfPages();
      for (let i = 1; i <= pageCount; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(140, 140, 140);
        doc.text(
          `Page ${i} of ${pageCount}`,
          pageWidth - margin,
          pageHeight - 10,
          { align: "right" }
        );
      }

      // Save PDF
      const sanitizedTitle = lesson.title.replace(/[^a-zA-Z0-9]/g, "_");
      const fileName = `Lesson_${sanitizedTitle}_${
        new Date().toISOString().split("T")[0]
      }.pdf`;
      doc.save(fileName);

      toast({
        title: "Success",
        description: "Lesson downloaded successfully",
      });
    } catch (error) {
      console.error("Error downloading lesson:", error);
      toast({
        title: "Error",
        description: "Failed to download lesson",
        variant: "destructive",
      });
    } finally {
      setDownloadingId(null);
    }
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
              <h1 className="text-2xl sm:text-3xl font-bold">My Lessons</h1>
            </div>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              View and download lessons from your teacher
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
            onClick={fetchLessons}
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
            title={`Available Lessons (${lessons.length})`}
            columns={[
              {
                key: "title",
                label: "Lesson",
                className: "min-w-[250px]",
                render: (lesson) => (
                  <div className="flex items-start gap-3">
                    <div className="mt-1">
                      <BookOpen className="h-5 w-5 text-muted-foreground" />
                    </div>
                    <div className="flex-1">
                      <p className="font-medium">{lesson.title}</p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {new Date(lesson.created_at).toLocaleDateString(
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
                key: "teacher",
                label: "Teacher",
                className: "min-w-[200px]",
                render: (lesson) => (
                  <UserAvatar
                    name={lesson.profiles?.full_name || "Unknown"}
                    email={lesson.profiles?.email || ""}
                    variant="secondary"
                  />
                ),
              },
              {
                key: "content",
                label: "Preview",
                className: "min-w-[300px]",
                render: (lesson) => {
                  const hasAttachments =
                    lesson.attachments && lesson.attachments.length > 0;
                  return (
                    <div className="space-y-1">
                      {lesson.content && (
                        <p className="text-sm text-muted-foreground line-clamp-2">
                          {lesson.content}
                        </p>
                      )}
                      {hasAttachments && (
                        <div className="flex items-center gap-2 flex-wrap">
                          {lesson.attachments.slice(0, 3).map((att, idx) => {
                            const url =
                              typeof att === "string" ? att : att.url || "";
                            const type =
                              typeof att === "string"
                                ? url.includes("video")
                                  ? "video"
                                  : url.includes("image")
                                  ? "image"
                                  : "file"
                                : att.type || "file";
                            return (
                              <div
                                key={idx}
                                className="flex items-center gap-1 text-xs text-muted-foreground"
                              >
                                {type.startsWith("image") && (
                                  <ImageIcon className="w-3 h-3" />
                                )}
                                {type.startsWith("video") && (
                                  <Video className="w-3 h-3" />
                                )}
                                {!type.startsWith("image") &&
                                  !type.startsWith("video") && (
                                    <FileText className="w-3 h-3" />
                                  )}
                                <span className="truncate max-w-[80px]">
                                  Attachment
                                </span>
                              </div>
                            );
                          })}
                          {lesson.attachments.length > 3 && (
                            <span className="text-xs text-muted-foreground">
                              +{lesson.attachments.length - 3} more
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  );
                },
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[250px] text-right",
                render: (lesson) => (
                  <div className="flex justify-end gap-2">
                    <Button
                      onClick={() => handleViewLesson(lesson)}
                      size="sm"
                      variant="outline"
                    >
                      <Eye className="mr-2 h-4 w-4" />
                      View
                    </Button>
                    <Button
                      onClick={() => handleDownloadLesson(lesson)}
                      size="sm"
                      variant="outline"
                      disabled={downloadingId === lesson.id || isOffline}
                      title={
                        isOffline ? "PDF download is not available offline" : ""
                      }
                    >
                      {downloadingId === lesson.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <Download className="mr-2 h-4 w-4" />
                          PDF
                        </>
                      )}
                    </Button>
                  </div>
                ),
              },
            ]}
            data={lessons}
            loading={loading}
            emptyMessage="No lessons available"
            emptyIcon={<FileText className="w-12 h-12 text-muted-foreground" />}
          />
        </motion.div>

        {/* View Lesson Modal */}
        <Dialog open={viewOpen} onOpenChange={setViewOpen}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            {viewLesson && (
              <>
                <DialogHeader>
                  <DialogTitle className="text-2xl">
                    {viewLesson.title}
                  </DialogTitle>
                </DialogHeader>

                <div className="mt-6 space-y-4">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <BookOpen className="h-5 w-5" />
                        Lesson Content
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="prose max-w-none">
                        {viewLesson.content && (
                          <p className="text-base leading-7 whitespace-pre-wrap mb-4">
                            {viewLesson.content}
                          </p>
                        )}
                        {viewLesson.attachments &&
                          viewLesson.attachments.length > 0 && (
                            <div className="space-y-4 mt-4">
                              <div className="border-t pt-4">
                                <h3 className="text-sm font-semibold mb-3 flex items-center gap-2">
                                  <FileText className="w-4 h-4" />
                                  Attachments ({viewLesson.attachments.length})
                                </h3>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                  {viewLesson.attachments.map((att, idx) => {
                                    const url =
                                      typeof att === "string"
                                        ? att
                                        : att.url || "";
                                    const name =
                                      typeof att === "string"
                                        ? url.split("/").pop() ||
                                          `Attachment ${idx + 1}`
                                        : att.name || `Attachment ${idx + 1}`;
                                    const type =
                                      typeof att === "string"
                                        ? url.includes("video")
                                          ? "video"
                                          : url.includes("image")
                                          ? "image"
                                          : "file"
                                        : att.type || "file";

                                    return (
                                      <div
                                        key={idx}
                                        className="border rounded-lg p-3 hover:bg-muted/50 transition-colors"
                                      >
                                        <div className="flex items-start gap-3">
                                          <div className="flex-shrink-0 mt-1">
                                            {type.startsWith("image") && (
                                              <ImageIcon className="w-5 h-5 text-blue-500" />
                                            )}
                                            {type.startsWith("video") && (
                                              <Video className="w-5 h-5 text-red-500" />
                                            )}
                                            {!type.startsWith("image") &&
                                              !type.startsWith("video") && (
                                                <FileText className="w-5 h-5 text-gray-500" />
                                              )}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <p className="text-sm font-medium truncate">
                                              {name}
                                            </p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                              {type.startsWith("image") &&
                                                "Image"}
                                              {type.startsWith("video") &&
                                                "Video"}
                                              {!type.startsWith("image") &&
                                                !type.startsWith("video") &&
                                                "Document"}
                                            </p>
                                          </div>
                                          <a
                                            href={url}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="flex-shrink-0 text-primary hover:text-primary/80"
                                          >
                                            <ExternalLink className="w-4 h-4" />
                                          </a>
                                        </div>
                                        {type.startsWith("image") && (
                                          <div className="mt-3 rounded-md overflow-hidden">
                                            <img
                                              src={url}
                                              alt={name}
                                              className="w-full h-auto max-h-48 object-cover"
                                              onError={(e) => {
                                                (
                                                  e.target as HTMLImageElement
                                                ).style.display = "none";
                                              }}
                                            />
                                          </div>
                                        )}
                                        {type.startsWith("video") && (
                                          <div className="mt-3 rounded-md overflow-hidden">
                                            <video
                                              src={url}
                                              controls
                                              className="w-full h-auto max-h-48"
                                              onError={(e) => {
                                                (
                                                  e.target as HTMLVideoElement
                                                ).style.display = "none";
                                              }}
                                            >
                                              Your browser does not support the
                                              video tag.
                                            </video>
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                      </div>
                    </CardContent>
                  </Card>

                  <div className="flex justify-end gap-2 pt-4 border-t">
                    <Button
                      variant="outline"
                      onClick={() => setViewOpen(false)}
                    >
                      Close
                    </Button>
                    <Button
                      onClick={() => {
                        handleDownloadLesson(viewLesson);
                        setViewOpen(false);
                      }}
                      disabled={downloadingId === viewLesson.id || isOffline}
                      title={
                        isOffline ? "PDF download is not available offline" : ""
                      }
                    >
                      {downloadingId === viewLesson.id ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Downloading...
                        </>
                      ) : (
                        <>
                          <Download className="mr-2 h-4 w-4" />
                          Download PDF
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}

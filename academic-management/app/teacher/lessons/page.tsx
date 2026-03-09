"use client";

import type React from "react";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sidebar } from "@/components/sidebar";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  BookOpen,
  Plus,
  Trash2,
  RefreshCw,
  Loader2,
  Calendar,
  Pencil,
  Upload,
  X,
  Image as ImageIcon,
  Video,
  FileText,
  File,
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

interface Attachment {
  url: string;
  path: string;
  type: string;
  size: number;
  name: string;
}

interface Lesson {
  id: string;
  title: string;
  content: string;
  created_at: string;
  attachments?: string[] | Attachment[];
}

export default function LessonsPage() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchLoading, setFetchLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [editingLesson, setEditingLesson] = useState<Lesson | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editContent, setEditContent] = useState("");
  const [editLoading, setEditLoading] = useState(false);
  const [attachments, setAttachments] = useState<Attachment[]>([]);
  const [editAttachments, setEditAttachments] = useState<Attachment[]>([]);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchLessons();
  }, []);

  const fetchLessons = async () => {
    setFetchLoading(true);
    try {
      const res = await fetch("/api/teacher/lesson");
      const data = await res.json();

      if (res.ok) {
        setLessons(data.lessons || []);
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to fetch lessons",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to fetch lessons",
        variant: "destructive",
      });
    } finally {
      setFetchLoading(false);
    }
  };

  const handleFileUpload = async (file: File) => {
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/teacher/lesson/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();

      if (res.ok) {
        return data;
      } else {
        toast({
          title: "Upload Failed",
          description: data.error || "Failed to upload file",
          variant: "destructive",
        });
        return null;
      }
    } catch (error) {
      toast({
        title: "Upload Error",
        description: "Failed to upload file. Please try again.",
        variant: "destructive",
      });
      return null;
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    for (const file of Array.from(files)) {
      const attachment = await handleFileUpload(file);
      if (attachment) {
        if (isEditDialogOpen) {
          setEditAttachments((prev) => [...prev, attachment]);
        } else {
          setAttachments((prev) => [...prev, attachment]);
        }
      }
    }
    // Reset input
    e.target.value = "";
  };

  const handleRemoveAttachment = (index: number, isEdit: boolean = false) => {
    if (isEdit) {
      setEditAttachments((prev) => prev.filter((_, i) => i !== index));
    } else {
      setAttachments((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith("image/")) return <ImageIcon className="w-4 h-4" />;
    if (type.startsWith("video/")) return <Video className="w-4 h-4" />;
    if (type === "application/pdf") return <FileText className="w-4 h-4" />;
    return <File className="w-4 h-4" />;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + " " + sizes[i];
  };

  const handleAddLesson = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!title.trim()) {
      toast({
        title: "Error",
        description: "Lesson title is required",
        variant: "destructive",
      });
      return;
    }

    if (!content.trim() && attachments.length === 0) {
      toast({
        title: "Error",
        description: "Lesson content or attachments are required",
        variant: "destructive",
      });
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/teacher/lesson", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          content,
          attachments: attachments.map((a) => a.url),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setTitle("");
        setContent("");
        setAttachments([]);
        setIsDialogOpen(false);
        toast({
          title: "Success",
          description: "Lesson created successfully!",
        });
        fetchLessons();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to create lesson",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create lesson",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleEditLesson = (lesson: Lesson) => {
    setEditingLesson(lesson);
    setEditTitle(lesson.title);
    setEditContent(lesson.content);
    // Convert attachments to Attachment format if they're strings
    if (lesson.attachments && lesson.attachments.length > 0) {
      const formattedAttachments = lesson.attachments.map((att) => {
        if (typeof att === "string") {
          return {
            url: att,
            path: "",
            type: att.includes("video") ? "video" : att.includes("image") ? "image" : "file",
            size: 0,
            name: att.split("/").pop() || "file",
          };
        }
        return att;
      });
      setEditAttachments(formattedAttachments);
    } else {
      setEditAttachments([]);
    }
    setIsEditDialogOpen(true);
  };

  const handleUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!editingLesson) return;

    if (!editTitle.trim()) {
      toast({
        title: "Error",
        description: "Lesson title is required",
        variant: "destructive",
      });
      return;
    }

    if (!editContent.trim() && editAttachments.length === 0) {
      toast({
        title: "Error",
        description: "Lesson content or attachments are required",
        variant: "destructive",
      });
      return;
    }

    setEditLoading(true);

    try {
      const res = await fetch("/api/teacher/lesson", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: editingLesson.id,
          title: editTitle,
          content: editContent,
          attachments: editAttachments.map((a) => a.url),
        }),
      });

      const data = await res.json();

      if (res.ok) {
        setEditingLesson(null);
        setEditTitle("");
        setEditContent("");
        setEditAttachments([]);
        setIsEditDialogOpen(false);
        toast({
          title: "Success",
          description: "Lesson updated successfully!",
        });
        fetchLessons();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to update lesson",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update lesson",
        variant: "destructive",
      });
    } finally {
      setEditLoading(false);
    }
  };

  const handleDeleteLesson = async (lessonId: string, lessonTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${lessonTitle}"?`)) {
      return;
    }

    try {
      const res = await fetch(`/api/teacher/lesson?id=${lessonId}`, {
        method: "DELETE",
      });

      const data = await res.json();

      if (res.ok) {
        toast({
          title: "Success",
          description: "Lesson deleted successfully",
        });
        fetchLessons();
      } else {
        toast({
          title: "Error",
          description: data.error || "Failed to delete lesson",
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to delete lesson",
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
            <h1 className="text-2xl sm:text-3xl font-bold">My Lessons</h1>
            <p className="text-xs sm:text-sm text-muted-foreground mt-1">
              Create and manage your lesson content
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
            <Button
              onClick={fetchLessons}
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
                  Create Lesson
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Create New Lesson</DialogTitle>
                  <DialogDescription>
                    Add a new lesson with title, content, and rich media attachments (images, videos, documents)
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={handleAddLesson} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="title">Lesson Title</Label>
                    <Input
                      id="title"
                      placeholder="Introduction to Mathematics"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="content">Lesson Content</Label>
                    <Textarea
                      id="content"
                      placeholder="Enter lesson content here..."
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="min-h-[300px]"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="attachments">Attachments (Images, Videos, Documents)</Label>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-2">
                        <Input
                          id="attachments"
                          type="file"
                          multiple
                          accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                          onChange={handleFileChange}
                          disabled={uploading}
                          className="flex-1"
                        />
                        {uploading && (
                          <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                        )}
                      </div>
                      {attachments.length > 0 && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                          {attachments.map((attachment, index) => (
                            <div
                              key={index}
                              className="flex items-center gap-2 p-2 border rounded-md bg-muted/50"
                            >
                              <div className="flex-shrink-0">
                                {getFileIcon(attachment.type)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs font-medium truncate">
                                  {attachment.name}
                                </p>
                                <p className="text-xs text-muted-foreground">
                                  {formatFileSize(attachment.size)}
                                </p>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => handleRemoveAttachment(index)}
                                className="h-8 w-8 p-0"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Supported: Images, Videos, PDF, Word, PowerPoint, Excel (Max 50MB per file)
                    </p>
                  </div>
                  <DialogFooter>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => {
                        setIsDialogOpen(false);
                        setTitle("");
                        setContent("");
                        setAttachments([]);
                      }}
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
                          Create Lesson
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
                  Total Lessons
                </CardTitle>
                <BookOpen className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{lessons.length}</div>
                <p className="text-xs text-muted-foreground mt-1">
                  Lessons created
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
            title={`All Lessons (${lessons.length})`}
            columns={[
              {
                key: "lesson",
                label: "Lesson",
                className: "min-w-[300px]",
                render: (lesson) => {
                  const attachments = Array.isArray(lesson.attachments) ? lesson.attachments : [];
                  const hasAttachments = attachments.length > 0;
                  const hasContent = lesson.content && lesson.content.trim().length > 0;
                  
                  return (
                    <div className="flex items-start space-x-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <BookOpen className="w-5 h-5 text-primary" />
                      </div>
                      <div className="flex flex-col flex-1 min-w-0">
                        <span className="font-semibold text-sm">
                          {lesson.title}
                        </span>
                        {hasContent && (
                          <span className="text-xs text-muted-foreground line-clamp-2 mt-1">
                            {lesson.content.substring(0, 100)}
                            {lesson.content.length > 100 ? "..." : ""}
                          </span>
                        )}
                        {hasAttachments && (
                          <div className="flex items-center gap-2 mt-2 flex-wrap">
                            {attachments.slice(0, 3).map((att, idx) => {
                              const url = typeof att === "string" ? att : att.url;
                              const type = typeof att === "string" 
                                ? (url.includes("video") ? "video" : url.includes("image") ? "image" : "file")
                                : att.type;
                              return (
                                <div key={idx} className="flex items-center gap-1 text-xs text-muted-foreground">
                                  {type.startsWith("image") && <ImageIcon className="w-3 h-3" />}
                                  {type.startsWith("video") && <Video className="w-3 h-3" />}
                                  {!type.startsWith("image") && !type.startsWith("video") && <FileText className="w-3 h-3" />}
                                  <span className="truncate max-w-[100px]">
                                    {typeof att === "string" ? "Attachment" : att.name || "File"}
                                  </span>
                                </div>
                              );
                            })}
                            {attachments.length > 3 && (
                              <span className="text-xs text-muted-foreground">
                                +{attachments.length - 3} more
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                },
              },
              {
                key: "created_at",
                label: "Created At",
                className: "w-[180px]",
                render: (lesson) => (
                  <div className="flex items-center space-x-2 text-sm">
                    <Calendar className="w-4 h-4 text-muted-foreground" />
                    <span className="text-muted-foreground">
                      {new Date(lesson.created_at).toLocaleDateString()}
                    </span>
                  </div>
                ),
              },
              {
                key: "actions",
                label: "Actions",
                className: "w-[150px] text-right",
                render: (lesson) => (
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditLesson(lesson)}
                      className="text-primary hover:text-primary"
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() =>
                        handleDeleteLesson(lesson.id, lesson.title)
                      }
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                ),
              },
            ]}
            data={lessons}
            loading={fetchLoading}
            emptyMessage="No lessons created yet"
            emptyIcon={<BookOpen className="w-12 h-12 text-muted-foreground" />}
          />
        </motion.div>

        {/* Edit Lesson Dialog */}
        <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Edit Lesson</DialogTitle>
              <DialogDescription>
                Update the lesson title, content, and rich media attachments
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleUpdateLesson} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">Lesson Title</Label>
                <Input
                  id="edit-title"
                  placeholder="Introduction to Mathematics"
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-content">Lesson Content</Label>
                <Textarea
                  id="edit-content"
                  placeholder="Enter lesson content here..."
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="min-h-[300px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-attachments">Attachments (Images, Videos, Documents)</Label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      id="edit-attachments"
                      type="file"
                      multiple
                      accept="image/*,video/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx"
                      onChange={handleFileChange}
                      disabled={uploading}
                      className="flex-1"
                    />
                    {uploading && (
                      <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                    )}
                  </div>
                  {editAttachments.length > 0 && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-2">
                      {editAttachments.map((attachment, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 p-2 border rounded-md bg-muted/50"
                        >
                          <div className="flex-shrink-0">
                            {getFileIcon(attachment.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-medium truncate">
                              {attachment.name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatFileSize(attachment.size)}
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemoveAttachment(index, true)}
                            className="h-8 w-8 p-0"
                          >
                            <X className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                <p className="text-xs text-muted-foreground">
                  Supported: Images, Videos, PDF, Word, PowerPoint, Excel (Max 50MB per file)
                </p>
              </div>
              <DialogFooter>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setIsEditDialogOpen(false);
                      setEditingLesson(null);
                      setEditTitle("");
                      setEditContent("");
                      setEditAttachments([]);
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
                      Update Lesson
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

import Dexie, { type Table } from "dexie";

// Define the interface for analytics data
export interface OfflineAnalytics {
  id?: number;
  userId: string;
  lessonsCount: number;
  quizzesCount: number;
  attendanceRate: number;
  averageScore: number;
  totalQuizAttempts: number;
  attendanceStats: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
  quizPerformanceTrend: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  recentQuizzes: Array<{
    id: string;
    score: number;
    attempted_at: string;
    quizzes: {
      id: string;
      title: string;
    };
  }>;
  availableLessons: Array<{
    id: string;
    title: string;
    created_at: string;
  }>;
  lastSynced: string;
}

// Define the interface for lessons data
export interface LessonAttachment {
  url?: string;
  name?: string;
  type?: string;
}

export type LessonAttachmentType = string | LessonAttachment;

export interface OfflineLesson {
  id?: number;
  userId: string;
  lessons: Array<{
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
  }>;
  lastSynced: string;
}

// Define the interface for quizzes data
export interface OfflineQuiz {
  id?: number;
  userId: string;
  quizzes: Array<{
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
  }>;
  lastSynced: string;
}

// Define the interface for quiz attempts (pending sync)
export interface OfflineQuizAttempt {
  id?: number;
  userId: string;
  quiz_id: string;
  answers: Record<string, string>;
  score: number;
  attempted_at: string;
  synced: boolean;
  sync_error?: string;
}

// Create the Dexie database
export class StudentOfflineDB extends Dexie {
  analytics!: Table<OfflineAnalytics>;
  lessons!: Table<OfflineLesson>;
  quizzes!: Table<OfflineQuiz>;
  quizAttempts!: Table<OfflineQuizAttempt>;

  constructor() {
    super("StudentOfflineDB");
    
    // Version 1 - initial schema with analytics only
    this.version(1).stores({
      analytics: "++id, userId, lastSynced",
    });
    
    // Version 2 - add lessons table
    this.version(2).stores({
      analytics: "++id, userId, lastSynced",
      lessons: "++id, userId, lastSynced",
    }).upgrade(async (tx) => {
      console.log("[OfflineDB] Upgrading to version 2 - adding lessons table");
    });
    
    // Version 3 - add quizzes and quiz attempts tables
    this.version(3).stores({
      analytics: "++id, userId, lastSynced",
      lessons: "++id, userId, lastSynced",
      quizzes: "++id, userId, lastSynced",
      quizAttempts: "++id, userId, quiz_id, synced",
    }).upgrade(async (tx) => {
      console.log("[OfflineDB] Upgrading to version 3 - adding quizzes and quiz attempts tables");
    });
  }
}

// Define the interface for teacher analytics data
export interface OfflineTeacherAnalytics {
  id?: number;
  userId: string;
  studentsCount: number;
  lessonsCount: number;
  quizzesCount: number;
  attendanceRate: number;
  attendanceStats: {
    present: number;
    absent: number;
    late: number;
    excused: number;
  };
  quizStatistics: {
    totalAttempts: number;
    averageScore: number;
  };
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
  quizPerformanceTrend: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  activityData: Array<{
    date: string;
    lessons: number;
    quizzes: number;
  }>;
  lastSynced: string;
}

// Create the Dexie database for teachers
export class TeacherOfflineDB extends Dexie {
  analytics!: Table<OfflineTeacherAnalytics>;

  constructor() {
    super("TeacherOfflineDB");
    
    // Version 1 - initial schema with analytics
    this.version(1).stores({
      analytics: "++id, userId, lastSynced",
    });
  }
}

// Define the interface for admin analytics data
export interface OfflineAdminAnalytics {
  id?: number;
  userId: string;
  activeTeachers: number;
  studentsCount: number;
  lessonsCount: number;
  quizzesCount: number;
  attendanceOverview: {
    present: number;
    absent: number;
    late: number;
    excused: number;
    total: number;
    rate: number;
  };
  quizStatistics: {
    totalAttempts: number;
    averageScore: number;
    totalQuizzes: number;
  };
  attendanceTrend: Array<{
    date: string;
    present: number;
    absent: number;
    late: number;
  }>;
  activityTrend: Array<{
    date: string;
    lessons: number;
    quizzes: number;
  }>;
  quizPerformanceTrend: Array<{
    date: string;
    averageScore: number;
    totalAttempts: number;
  }>;
  lessonTrends: Array<{
    name: string;
    value: number;
  }>;
  lastSynced: string;
}

// Create the Dexie database for admins
export class AdminOfflineDB extends Dexie {
  analytics!: Table<OfflineAdminAnalytics>;

  constructor() {
    super("AdminOfflineDB");
    
    // Version 1 - initial schema with analytics
    this.version(1).stores({
      analytics: "++id, userId, lastSynced",
    });
  }
}

// Create a singleton instance for students
export const db = new StudentOfflineDB();

// Create a singleton instance for teachers
export const teacherDb = new TeacherOfflineDB();

// Create a singleton instance for admins
export const adminDb = new AdminOfflineDB();


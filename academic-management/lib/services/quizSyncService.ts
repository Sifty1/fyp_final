"use client";

import { db, type OfflineQuizAttempt } from "@/lib/db/offline-db";

/**
 * Service to sync offline quiz attempts to the server
 */
export class QuizSyncService {
  /**
   * Sync all unsynced quiz attempts
   */
  static async syncUnsyncedAttempts(userId: string): Promise<void> {
    try {
      console.log("[QuizSync] Syncing unsynced quiz attempts...");
      
      const unsyncedAttempts = await db.quizAttempts
        .where("userId")
        .equals(userId)
        .and((a) => !a.synced)
        .toArray();

      console.log("[QuizSync] Found", unsyncedAttempts.length, "unsynced attempts");

      for (const attempt of unsyncedAttempts) {
        try {
          const res = await fetch("/api/student/quiz/submit", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              quiz_id: attempt.quiz_id,
              answers: attempt.answers,
              score: attempt.score,
            }),
          });

          const data = await res.json();

          if (res.ok) {
            // Mark as synced
            await db.quizAttempts.update(attempt.id!, {
              synced: true,
              sync_error: undefined,
            });
            console.log("[QuizSync] Successfully synced attempt for quiz:", attempt.quiz_id);
          } else {
            // Mark sync error
            await db.quizAttempts.update(attempt.id!, {
              sync_error: data.error || "Failed to sync",
            });
            console.error("[QuizSync] Failed to sync attempt:", data.error);
          }
        } catch (err) {
          console.error("[QuizSync] Error syncing attempt:", err);
          await db.quizAttempts.update(attempt.id!, {
            sync_error: err instanceof Error ? err.message : "Network error",
          });
        }
      }
    } catch (err) {
      console.error("[QuizSync] Error syncing attempts:", err);
    }
  }

  /**
   * Save quiz attempt offline
   */
  static async saveOfflineAttempt(
    userId: string,
    quizId: string,
    answers: Record<string, string>,
    score: number
  ): Promise<void> {
    try {
      console.log("[QuizSync] Saving offline quiz attempt:", quizId);
      
      // Check if attempt already exists
      const existing = await db.quizAttempts
        .where("userId")
        .equals(userId)
        .and((a) => a.quiz_id === quizId)
        .first();

      if (existing) {
        // Update existing attempt
        await db.quizAttempts.update(existing.id!, {
          answers,
          score,
          attempted_at: new Date().toISOString(),
          synced: false,
          sync_error: undefined,
        });
        console.log("[QuizSync] Updated existing offline attempt");
      } else {
        // Create new attempt
        await db.quizAttempts.add({
          userId,
          quiz_id: quizId,
          answers,
          score,
          attempted_at: new Date().toISOString(),
          synced: false,
        });
        console.log("[QuizSync] Created new offline attempt");
      }
    } catch (err) {
      console.error("[QuizSync] Error saving offline attempt:", err);
      throw err;
    }
  }

  /**
   * Submit quiz (online or offline)
   */
  static async submitQuiz(
    userId: string,
    quizId: string,
    answers: Record<string, string>,
    score: number
  ): Promise<{ success: boolean; synced: boolean; error?: string }> {
    if (navigator.onLine) {
      try {
        // Try to submit online
        const res = await fetch("/api/student/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quiz_id: quizId,
            answers,
            score,
          }),
        });

        const data = await res.json();

        if (res.ok) {
          // Also save offline for consistency
          await this.saveOfflineAttempt(userId, quizId, answers, score);
          // Mark as synced
          const attempt = await db.quizAttempts
            .where("userId")
            .equals(userId)
            .and((a) => a.quiz_id === quizId)
            .first();
          if (attempt) {
            await db.quizAttempts.update(attempt.id!, { synced: true });
          }
          
          return { success: true, synced: true };
        } else {
          // Save offline as fallback
          await this.saveOfflineAttempt(userId, quizId, answers, score);
          return { success: true, synced: false, error: data.error };
        }
      } catch (err) {
        // Save offline as fallback
        await this.saveOfflineAttempt(userId, quizId, answers, score);
        return {
          success: true,
          synced: false,
          error: err instanceof Error ? err.message : "Network error",
        };
      }
    } else {
      // Offline - save to Dexie
      await this.saveOfflineAttempt(userId, quizId, answers, score);
      return { success: true, synced: false };
    }
  }
}


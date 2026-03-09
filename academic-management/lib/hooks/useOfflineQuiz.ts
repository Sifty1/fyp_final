"use client";

import { useEffect, useState, useCallback } from "react";
import { db, type OfflineQuizAttempt } from "@/lib/db/offline-db";
import { createClient } from "@/lib/supabase/client";

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface Quiz {
  id: string;
  title: string;
  questions: Question[] | string | null;
  attempted?: boolean;
  score?: number | null;
  attempted_at?: string | null;
}

interface PreviousAttempt {
  id: string;
  score: number;
  attempted_at: string;
  answers: Record<string, string>;
}

export function useOfflineQuiz(quizId: string) {
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [previousAttempt, setPreviousAttempt] =
    useState<PreviousAttempt | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

  const parseQuestions = useCallback((rawQuestions: Quiz["questions"]) => {
    if (!rawQuestions) {
      return [];
    }

    if (Array.isArray(rawQuestions)) {
      return rawQuestions;
    }

    if (typeof rawQuestions === "string") {
      try {
        const parsed = JSON.parse(rawQuestions);
        return Array.isArray(parsed) ? parsed : [];
      } catch (err) {
        console.error("[OfflineQuiz] Failed to parse questions JSON:", err);
        return [];
      }
    }

    return rawQuestions as Question[];
  }, []);

  const updateOfflineQuizRecord = useCallback(
    async (userId: string, apiQuiz: Quiz, attempt: PreviousAttempt | null) => {
      try {
        const parsedQuestions = parseQuestions(apiQuiz.questions);
        const apiQuizAny = apiQuiz as any;
        const [existingRecord, offlineAttempt] = await Promise.all([
          db.quizzes.where("userId").equals(userId).first(),
          db.quizAttempts
            .where("userId")
            .equals(userId)
            .and((a) => a.quiz_id === quizId && !a.synced)
            .first(),
        ]);

        const attemptSource = attempt || offlineAttempt || null;

        const baseProfiles = apiQuizAny?.profiles || {
          id: "",
          full_name: "",
          email: "",
        };

        const createdAt = apiQuizAny?.created_at || new Date().toISOString();

        if (existingRecord) {
          const updatedQuizzes = [...existingRecord.quizzes];
          const existingIndex = updatedQuizzes.findIndex(
            (q) => q.id === apiQuiz.id
          );
          const existingQuiz =
            existingIndex >= 0 ? updatedQuizzes[existingIndex] : undefined;

          const mergedQuiz = {
            id: apiQuiz.id,
            title: apiQuiz.title,
            created_at:
              apiQuizAny?.created_at ?? existingQuiz?.created_at ?? createdAt,
            profiles:
              apiQuizAny?.profiles ?? existingQuiz?.profiles ?? baseProfiles,
            questions: parsedQuestions,
            attempted:
              existingQuiz?.attempted ||
              !!attemptSource ||
              apiQuiz.attempted ||
              false,
            score:
              attemptSource?.score ??
              existingQuiz?.score ??
              apiQuizAny?.score ??
              null,
            attempted_at:
              attemptSource?.attempted_at ??
              existingQuiz?.attempted_at ??
              apiQuizAny?.attempted_at ??
              null,
          };

          if (existingIndex >= 0) {
            updatedQuizzes[existingIndex] = mergedQuiz;
          } else {
            updatedQuizzes.push(mergedQuiz);
          }

          await db.quizzes.update(existingRecord.id!, {
            quizzes: updatedQuizzes,
            lastSynced: new Date().toISOString(),
          });
        } else {
          await db.quizzes.add({
            userId,
            quizzes: [
              {
                id: apiQuiz.id,
                title: apiQuiz.title,
                created_at: createdAt,
                profiles: baseProfiles,
                questions: parsedQuestions,
                attempted: !!attemptSource || apiQuizAny?.attempted || false,
                score: attemptSource?.score ?? apiQuizAny?.score ?? null,
                attempted_at:
                  attemptSource?.attempted_at ??
                  apiQuizAny?.attempted_at ??
                  null,
              },
            ],
            lastSynced: new Date().toISOString(),
          });
        }
      } catch (err) {
        console.error("[OfflineQuiz] Error updating offline quiz cache:", err);
      }
    },
    [parseQuestions, quizId]
  );

  // Check online status
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      setIsOffline(false);
    };
    const handleOffline = () => {
      setIsOnline(false);
      setIsOffline(true);
    };

    setIsOnline(navigator.onLine);
    setIsOffline(!navigator.onLine);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  // Get current user ID
  const getUserId = useCallback(async () => {
    const storedUserId = localStorage.getItem("student_user_id");
    if (storedUserId) {
      return storedUserId;
    }

    if (navigator.onLine) {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user?.id) {
          localStorage.setItem("student_user_id", user.id);
          return user.id;
        }
      } catch (err) {
        console.error("[OfflineQuiz] Error getting user ID:", err);
      }
    }

    return null;
  }, []);

  // Load quiz from offline database
  const loadFromOffline = useCallback(
    async (userId: string) => {
      try {
        console.log("[OfflineQuiz] Loading quiz from offline DB:", quizId);

        // Get quiz from offline quizzes list
        const offlineQuizzes = await db.quizzes
          .where("userId")
          .equals(userId)
          .first();

        if (offlineQuizzes && offlineQuizzes.quizzes) {
          const foundQuiz = offlineQuizzes.quizzes.find((q) => q.id === quizId);
          if (foundQuiz) {
            setQuiz({
              id: foundQuiz.id,
              title: foundQuiz.title,
              questions: parseQuestions(foundQuiz.questions),
            });

            // Check for offline attempts
            const offlineAttempt = await db.quizAttempts
              .where("userId")
              .equals(userId)
              .and((a) => a.quiz_id === quizId)
              .first();

            if (offlineAttempt) {
              setPreviousAttempt({
                id: offlineAttempt.id?.toString() || "",
                score: offlineAttempt.score,
                attempted_at: offlineAttempt.attempted_at,
                answers: offlineAttempt.answers,
              });
            }

            return true;
          }
        }
        return false;
      } catch (err) {
        console.error("[OfflineQuiz] Error loading quiz from offline DB:", err);
        return false;
      }
    },
    [quizId, parseQuestions]
  );

  // Fetch quiz from API
  const fetchFromAPI = useCallback(async () => {
    try {
      const res = await fetch(`/api/student/quiz/${quizId}`, {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch quiz");
      }

      const result = await res.json();
      return {
        quiz: result.quiz as Quiz,
        previousAttempt: result.previousAttempt as PreviousAttempt | null,
      };
    } catch (err) {
      console.error("[OfflineQuiz] Error fetching quiz from API:", err);
      throw err;
    }
  }, [quizId]);

  // Sync quiz data
  const syncQuiz = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = await getUserId();

      if (!userId) {
        if (!isOnline) {
          // Try to load from any offline data
          try {
            const allOfflineQuizzes = await db.quizzes.toArray();
            for (const offlineQuizzes of allOfflineQuizzes) {
              const foundQuiz = offlineQuizzes.quizzes.find(
                (q) => q.id === quizId
              );
              if (foundQuiz) {
                setQuiz({
                  id: foundQuiz.id,
                  title: foundQuiz.title,
                  questions: parseQuestions(foundQuiz.questions),
                });

                const offlineAttempt = await db.quizAttempts
                  .where("quiz_id")
                  .equals(quizId)
                  .first();

                if (offlineAttempt) {
                  setPreviousAttempt({
                    id: offlineAttempt.id?.toString() || "",
                    score: offlineAttempt.score,
                    attempted_at: offlineAttempt.attempted_at,
                    answers: offlineAttempt.answers,
                  });
                }

                setLoading(false);
                return;
              }
            }
          } catch (err) {
            console.error(
              "[OfflineQuiz] Error loading from offline data:",
              err
            );
          }
        }

        setError(
          isOnline ? "User not authenticated" : "Quiz not available offline"
        );
        setLoading(false);
        return;
      }

      // Try to load from offline first
      const offlineLoaded = await loadFromOffline(userId);

      // If online, fetch from API
      if (isOnline) {
        try {
          console.log("[OfflineQuiz] Fetching from API...");
          const apiData = await fetchFromAPI();
          console.log("[OfflineQuiz] Fetched from API");

          const parsedQuestions = parseQuestions(
            apiData.quiz?.questions ?? null
          );
          const quizWithParsedQuestions = {
            ...apiData.quiz,
            questions: parsedQuestions,
          };

          setQuiz(quizWithParsedQuestions);
          setPreviousAttempt(apiData.previousAttempt);

          if (apiData.quiz) {
            await updateOfflineQuizRecord(
              userId,
              quizWithParsedQuestions,
              apiData.previousAttempt
            );
          }

          // If there's an unsynced offline attempt, use it
          const unsyncedAttempt = await db.quizAttempts
            .where("userId")
            .equals(userId)
            .and((a) => a.quiz_id === quizId && !a.synced)
            .first();

          if (unsyncedAttempt && !apiData.previousAttempt) {
            setPreviousAttempt({
              id: unsyncedAttempt.id?.toString() || "",
              score: unsyncedAttempt.score,
              attempted_at: unsyncedAttempt.attempted_at,
              answers: unsyncedAttempt.answers,
            });
          }
        } catch (err) {
          console.error("[OfflineQuiz] API fetch failed:", err);
          if (!offlineLoaded) {
            setError("Failed to load quiz. Please check your connection.");
          }
        }
      } else {
        // Offline mode
        if (!offlineLoaded) {
          setError("Quiz not available offline");
        }
      }
    } catch (err) {
      console.error("[OfflineQuiz] Sync error:", err);
      setError(err instanceof Error ? err.message : "Failed to load quiz");
    } finally {
      setLoading(false);
    }
  }, [
    isOnline,
    quizId,
    getUserId,
    fetchFromAPI,
    loadFromOffline,
    parseQuestions,
    updateOfflineQuizRecord,
  ]);

  // Initial load
  useEffect(() => {
    if (quizId) {
      if (!navigator.onLine) {
        const loadOfflineData = async () => {
          try {
            const userId = localStorage.getItem("student_user_id");
            if (userId) {
              const loaded = await loadFromOffline(userId);
              if (loaded) {
                setLoading(false);
                console.log("[OfflineQuiz] Loaded offline quiz on mount");
                return;
              }
            }
          } catch (err) {
            console.error(
              "[OfflineQuiz] Error loading offline quiz on mount:",
              err
            );
          }
        };
        loadOfflineData().then(() => {
          syncQuiz();
        });
      } else {
        syncQuiz();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId]);

  return {
    quiz,
    previousAttempt,
    loading,
    error,
    isOnline,
    isOffline,
    refetch: syncQuiz,
  };
}

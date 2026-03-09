"use client";

import { useEffect, useState, useCallback } from "react";
import { db, type OfflineQuiz } from "@/lib/db/offline-db";
import { createClient } from "@/lib/supabase/client";
import { QuizSyncService } from "@/lib/services/quizSyncService";

interface Question {
  question: string;
  options: string[];
  correctAnswer: number;
}

interface Quiz {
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
}

export function useOfflineQuizzes() {
  const [quizzes, setQuizzes] = useState<Quiz[]>([]);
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
        console.error("[OfflineQuizzes] Failed to parse questions JSON:", err);
        return [];
      }
    }

    return rawQuestions as Question[];
  }, []);

  const hydrateQuizQuestions = useCallback(
    async (quizzesToHydrate: Quiz[]) => {
      if (quizzesToHydrate.length === 0) {
        return [];
      }

      const quizzesNeedingDetails = quizzesToHydrate.filter((quiz) => {
        const parsed = parseQuestions(quiz.questions);
        return !parsed || parsed.length === 0;
      });

      if (quizzesNeedingDetails.length === 0) {
        return quizzesToHydrate.map((quiz) => ({
          ...quiz,
          questions: parseQuestions(quiz.questions),
        }));
      }

      const detailResults = await Promise.all(
        quizzesNeedingDetails.map(async (quiz) => {
          try {
            const res = await fetch(`/api/student/quiz/${quiz.id}?prefetch=1`, {
              cache: "no-store",
            });

            if (!res.ok) {
              throw new Error(`Failed to prefetch quiz ${quiz.id}`);
            }

            const result = await res.json();
            return {
              id: quiz.id,
              questions: result.quiz?.questions ?? quiz.questions,
            };
          } catch (err) {
            console.error(
              `[OfflineQuizzes] Error prefetching quiz ${quiz.id} details:`,
              err
            );
            return {
              id: quiz.id,
              questions: quiz.questions,
            };
          }
        })
      );

      const detailMap = new Map(
        detailResults.map((detail) => [
          detail.id,
          parseQuestions(detail.questions),
        ])
      );

      return quizzesToHydrate.map((quiz) => ({
        ...quiz,
        questions: detailMap.has(quiz.id)
          ? detailMap.get(quiz.id)!
          : parseQuestions(quiz.questions),
      }));
    },
    [parseQuestions]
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

  // Get current user ID - works offline by using localStorage
  const getUserId = useCallback(async () => {
    const storedUserId = localStorage.getItem("student_user_id");
    if (storedUserId) {
      console.log(
        "[OfflineQuizzes] Using stored user ID from localStorage:",
        storedUserId
      );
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
          console.log(
            "[OfflineQuizzes] Stored user ID in localStorage:",
            user.id
          );
          return user.id;
        }
      } catch (err) {
        console.error(
          "[OfflineQuizzes] Error getting user ID from Supabase:",
          err
        );
      }
    }

    if (!navigator.onLine) {
      try {
        const allOfflineData = await db.quizzes.toArray();
        if (allOfflineData.length > 0) {
          const userId = allOfflineData[0].userId;
          console.log(
            "[OfflineQuizzes] Using user ID from existing offline data:",
            userId
          );
          localStorage.setItem("student_user_id", userId);
          return userId;
        }
      } catch (err) {
        console.error(
          "[OfflineQuizzes] Error getting user ID from offline data:",
          err
        );
      }
    }

    return null;
  }, []);

  // Load quizzes from offline database
  const loadFromOffline = useCallback(
    async (userId: string) => {
      try {
        console.log(
          "[OfflineQuizzes] Loading from offline DB for user:",
          userId
        );
        const offlineData = await db.quizzes
          .where("userId")
          .equals(userId)
          .first();

        if (
          offlineData &&
          offlineData.quizzes &&
          offlineData.quizzes.length > 0
        ) {
          console.log(
            "[OfflineQuizzes] Found offline data:",
            offlineData.quizzes.length,
            "quizzes"
          );

          // Merge with offline quiz attempts to update status
          const offlineAttempts = await db.quizAttempts
            .where("userId")
            .equals(userId)
            .toArray();

          const attemptsMap = new Map(
            offlineAttempts.map(
              (a: { quiz_id: string; score: number; attempted_at: string }) => [
                a.quiz_id,
                a,
              ]
            )
          );

          // Update quiz status with offline attempts
          const quizzesWithOfflineAttempts = offlineData.quizzes.map((quiz) => {
            const offlineAttempt = attemptsMap.get(quiz.id);
            const baseQuiz = {
              ...quiz,
              questions: parseQuestions(quiz.questions),
            };

            if (offlineAttempt && !quiz.attempted) {
              return {
                ...baseQuiz,
                attempted: true,
                score: offlineAttempt.score,
                attempted_at: offlineAttempt.attempted_at,
              };
            }
            return baseQuiz;
          });

          setQuizzes(quizzesWithOfflineAttempts);
          return true;
        } else {
          console.log("[OfflineQuizzes] No offline data found");
          return false;
        }
      } catch (err) {
        console.error(
          "[OfflineQuizzes] Error loading quizzes from offline DB:",
          err
        );
        return false;
      }
    },
    [parseQuestions]
  );

  // Save quizzes to offline database
  const saveToOffline = useCallback(async (userId: string, data: Quiz[]) => {
    try {
      console.log(
        "[OfflineQuizzes] Saving to offline DB:",
        data.length,
        "quizzes"
      );

      await db.quizzes.where("userId").equals(userId).delete();

      if (data.length > 0) {
        await db.quizzes.add({
          userId,
          quizzes: data,
          lastSynced: new Date().toISOString(),
        });
        console.log("[OfflineQuizzes] Successfully saved to offline DB");
      } else {
        console.log("[OfflineQuizzes] No quizzes to save");
      }
    } catch (err) {
      console.error(
        "[OfflineQuizzes] Error saving quizzes to offline DB:",
        err
      );
      throw err;
    }
  }, []);

  // Fetch quizzes from API
  const fetchFromAPI = useCallback(async () => {
    try {
      const res = await fetch("/api/student/quizzes", {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch quizzes");
      }

      const result = await res.json();
      return (result.quizzes || []) as Quiz[];
    } catch (err) {
      console.error("[OfflineQuizzes] Error fetching quizzes from API:", err);
      throw err;
    }
  }, []);

  // Sync data
  const syncData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const userId = await getUserId();

      if (!userId) {
        if (!isOnline) {
          console.log(
            "[OfflineQuizzes] No user ID, trying to load from any offline data..."
          );
          try {
            const allOfflineData = await db.quizzes.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];
              console.log(
                "[OfflineQuizzes] Found offline data without user ID:",
                firstData.quizzes.length,
                "quizzes"
              );

              // Merge with offline attempts
              const offlineAttempts = await db.quizAttempts.toArray();
              const attemptsMap = new Map(
                offlineAttempts.map(
                  (a: {
                    quiz_id: string;
                    score: number;
                    attempted_at: string;
                  }) => [a.quiz_id, a]
                )
              );

              const quizzesWithAttempts = firstData.quizzes.map((quiz) => {
                const offlineAttempt = attemptsMap.get(quiz.id);
                const baseQuiz = {
                  ...quiz,
                  questions: parseQuestions(quiz.questions),
                };
                if (offlineAttempt && !quiz.attempted) {
                  return {
                    ...baseQuiz,
                    attempted: true,
                    score: offlineAttempt.score,
                    attempted_at: offlineAttempt.attempted_at,
                  };
                }
                return baseQuiz;
              });

              setQuizzes(quizzesWithAttempts);
              setLoading(false);
              return;
            }
          } catch (err) {
            console.error(
              "[OfflineQuizzes] Error loading from offline data:",
              err
            );
          }
        }

        if (isOnline) {
          setError("User not authenticated");
        } else {
          setError(
            "No offline quizzes available. Please connect to the internet."
          );
        }
        setLoading(false);
        return;
      }

      // Always try to load from offline first (for fast display)
      const offlineLoaded = await loadFromOffline(userId);

      // If online, fetch from API and update
      if (isOnline) {
        try {
          console.log("[OfflineQuizzes] Fetching from API...");
          const apiData = await fetchFromAPI();
          console.log(
            "[OfflineQuizzes] Fetched from API:",
            apiData.length,
            "quizzes"
          );

          // Merge with offline attempts that haven't synced yet
          const unsyncedAttempts = await db.quizAttempts
            .where("userId")
            .equals(userId)
            .and((a: { synced: boolean }) => !a.synced)
            .toArray();

          const attemptsMap = new Map(
            unsyncedAttempts.map(
              (a: { quiz_id: string; score: number; attempted_at: string }) => [
                a.quiz_id,
                a,
              ]
            )
          );

          // Update quiz status with unsynced attempts
          const quizzesWithUnsyncedAttempts = apiData.map((quiz) => {
            const unsyncedAttempt = attemptsMap.get(quiz.id);
            if (unsyncedAttempt && !quiz.attempted) {
              return {
                ...quiz,
                attempted: true,
                score: unsyncedAttempt.score,
                attempted_at: unsyncedAttempt.attempted_at,
              };
            }
            return quiz;
          });

          const hydratedQuizzes = await hydrateQuizQuestions(
            quizzesWithUnsyncedAttempts
          );

          // Save to offline database
          await saveToOffline(userId, hydratedQuizzes);
          console.log("[OfflineQuizzes] Saved to offline DB");

          // Update state with fresh data
          setQuizzes(hydratedQuizzes);
          console.log("[OfflineQuizzes] State updated with API data");
        } catch (err) {
          console.error("[OfflineQuizzes] API fetch failed:", err);
          if (!offlineLoaded) {
            setError("Failed to load quizzes. Please check your connection.");
          } else {
            console.log("[OfflineQuizzes] Using offline data as fallback");
          }
        }
      } else {
        // Offline mode - load from Dexie
        console.log("[OfflineQuizzes] Offline mode - loading from DB");
        if (!offlineLoaded) {
          setError(
            "No offline quizzes available. Please connect to the internet."
          );
          setQuizzes([]);
        } else {
          console.log("[OfflineQuizzes] Loaded from offline DB successfully");
        }
      }
    } catch (err) {
      console.error("[OfflineQuizzes] Sync error:", err);
      setError(err instanceof Error ? err.message : "Failed to load quizzes");
    } finally {
      setLoading(false);
    }
  }, [
    isOnline,
    getUserId,
    fetchFromAPI,
    loadFromOffline,
    saveToOffline,
    hydrateQuizQuestions,
    parseQuestions,
  ]);

  // Initial load - load immediately from offline if offline
  useEffect(() => {
    if (!navigator.onLine) {
      const loadOfflineData = async () => {
        try {
          const userId = localStorage.getItem("student_user_id");
          if (userId) {
            const loaded = await loadFromOffline(userId);
            if (loaded) {
              setLoading(false);
              console.log("[OfflineQuizzes] Loaded offline data on mount");
              return;
            }
          } else {
            const allOfflineData = await db.quizzes.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];

              // Merge with offline attempts
              const offlineAttempts = await db.quizAttempts.toArray();
              const attemptsMap = new Map(
                offlineAttempts.map(
                  (a: {
                    quiz_id: string;
                    score: number;
                    attempted_at: string;
                  }) => [a.quiz_id, a]
                )
              );

              const quizzesWithAttempts = firstData.quizzes.map((quiz) => {
                const offlineAttempt = attemptsMap.get(quiz.id);
                const baseQuiz = {
                  ...quiz,
                  questions: parseQuestions(quiz.questions),
                };
                if (offlineAttempt && !quiz.attempted) {
                  return {
                    ...baseQuiz,
                    attempted: true,
                    score: offlineAttempt.score,
                    attempted_at: offlineAttempt.attempted_at,
                  };
                }
                return baseQuiz;
              });

              setQuizzes(quizzesWithAttempts);
              setLoading(false);
              console.log(
                "[OfflineQuizzes] Loaded offline data on mount (no userId)"
              );
              return;
            }
          }
        } catch (err) {
          console.error(
            "[OfflineQuizzes] Error loading offline data on mount:",
            err
          );
        }
      };
      loadOfflineData().then(() => {
        syncData();
      });
    } else {
      syncData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && !loading) {
      syncData();
      // Also sync unsynced quiz attempts
      const syncAttempts = async () => {
        const userId = localStorage.getItem("student_user_id");
        if (userId) {
          await QuizSyncService.syncUnsyncedAttempts(userId);
          // Refresh quizzes to show updated status
          await syncData();
        }
      };
      syncAttempts();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  return {
    quizzes,
    loading,
    error,
    isOnline,
    isOffline,
    refetch: syncData,
  };
}

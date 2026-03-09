"use client";

import { useEffect, useState, useCallback } from "react";
import { teacherDb, type OfflineTeacherAnalytics } from "@/lib/db/offline-db";
import { createClient } from "@/lib/supabase/client";

interface Analytics {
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
}

export function useOfflineTeacherAnalytics() {
  const [analytics, setAnalytics] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState(true);
  const [isOffline, setIsOffline] = useState(false);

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
    // First, try to get from localStorage (works offline)
    const storedUserId = localStorage.getItem("teacher_user_id");
    if (storedUserId) {
      console.log("[OfflineTeacherAnalytics] Using stored user ID from localStorage:", storedUserId);
      return storedUserId;
    }

    // If online, try to get from Supabase and store it
    if (navigator.onLine) {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (user?.id) {
          // Store in localStorage for offline use
          localStorage.setItem("teacher_user_id", user.id);
          console.log("[OfflineTeacherAnalytics] Stored user ID in localStorage:", user.id);
          return user.id;
        }
      } catch (err) {
        console.error("[OfflineTeacherAnalytics] Error getting user ID from Supabase:", err);
      }
    }

    // If offline and no stored ID, try to get from any existing offline data
    if (!navigator.onLine) {
      try {
        const allOfflineData = await teacherDb.analytics.toArray();
        if (allOfflineData.length > 0) {
          const userId = allOfflineData[0].userId;
          console.log("[OfflineTeacherAnalytics] Using user ID from existing offline data:", userId);
          localStorage.setItem("teacher_user_id", userId);
          return userId;
        }
      } catch (err) {
        console.error("[OfflineTeacherAnalytics] Error getting user ID from offline data:", err);
      }
    }

    return null;
  }, []);

  // Load analytics from offline database
  const loadFromOffline = useCallback(async (userId: string) => {
    try {
      console.log("[OfflineTeacherAnalytics] Loading from offline DB for user:", userId);
      const offlineData = await teacherDb.analytics
        .where("userId")
        .equals(userId)
        .first();

      if (offlineData) {
        console.log("[OfflineTeacherAnalytics] Found offline data");
        const {
          studentsCount,
          lessonsCount,
          quizzesCount,
          attendanceRate,
          attendanceStats,
          quizStatistics,
          attendanceTrend,
          quizPerformanceTrend,
          activityData,
        } = offlineData;

        setAnalytics({
          studentsCount,
          lessonsCount,
          quizzesCount,
          attendanceRate,
          attendanceStats,
          quizStatistics,
          attendanceTrend,
          quizPerformanceTrend,
          activityData,
        });
        return true;
      } else {
        console.log("[OfflineTeacherAnalytics] No offline data found");
        return false;
      }
    } catch (err) {
      console.error("[OfflineTeacherAnalytics] Error loading from offline DB:", err);
      return false;
    }
  }, []);

  // Save analytics to offline database
  const saveToOffline = useCallback(
    async (userId: string, data: Analytics) => {
      try {
        console.log("[OfflineTeacherAnalytics] Saving to offline DB");

        // Delete existing data for this user
        await teacherDb.analytics
          .where("userId")
          .equals(userId)
          .delete();

        // Add new data
        await teacherDb.analytics.add({
          userId,
          ...data,
          lastSynced: new Date().toISOString(),
        });
        console.log("[OfflineTeacherAnalytics] Successfully saved to offline DB");
      } catch (err) {
        console.error("[OfflineTeacherAnalytics] Error saving to offline DB:", err);
        throw err; // Re-throw to handle in calling function
      }
    },
    []
  );

  // Fetch analytics from API
  const fetchFromAPI = useCallback(async () => {
    try {
      const res = await fetch("/api/teacher/analytics", {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch analytics");
      }

      const result = await res.json();
      return result.analytics as Analytics;
    } catch (err) {
      console.error("[OfflineTeacherAnalytics] Error fetching from API:", err);
      throw err;
    }
  }, []);

  // Sync data
  const syncData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      // Get user ID (works offline via localStorage)
      const userId = await getUserId();

      if (!userId) {
        // If offline, try to load from any existing data
        if (!isOnline) {
          console.log("[OfflineTeacherAnalytics] No user ID, trying to load from any offline data...");
          try {
            const allOfflineData = await teacherDb.analytics.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];
              console.log("[OfflineTeacherAnalytics] Found offline data without user ID");
              const {
                studentsCount,
                lessonsCount,
                quizzesCount,
                attendanceRate,
                attendanceStats,
                quizStatistics,
                attendanceTrend,
                quizPerformanceTrend,
                activityData,
              } = firstData;

              setAnalytics({
                studentsCount,
                lessonsCount,
                quizzesCount,
                attendanceRate,
                attendanceStats,
                quizStatistics,
                attendanceTrend,
                quizPerformanceTrend,
                activityData,
              });
              setLoading(false);
              return;
            }
          } catch (err) {
            console.error("[OfflineTeacherAnalytics] Error loading from offline data:", err);
          }
        }

        // Only show error if online (offline should work with cached data)
        if (isOnline) {
          setError("User not authenticated");
        } else {
          setError("No offline data available. Please connect to the internet.");
        }
        setLoading(false);
        return;
      }

      // Always try to load from offline first (for fast display)
      const offlineLoaded = await loadFromOffline(userId);

      // If we have offline data, show it immediately (don't wait for API)
      if (offlineLoaded) {
        setLoading(false);
        console.log("[OfflineTeacherAnalytics] Showing offline data immediately");
      }

      // If online, fetch from API and update in the background
      if (isOnline) {
        try {
          console.log("[OfflineTeacherAnalytics] Fetching from API...");
          const apiData = await fetchFromAPI();
          console.log("[OfflineTeacherAnalytics] Fetched from API");

          // Save to offline database
          await saveToOffline(userId, apiData);
          console.log("[OfflineTeacherAnalytics] Saved to offline DB");

          // Update state with fresh data
          setAnalytics(apiData);
          console.log("[OfflineTeacherAnalytics] State updated with API data");
        } catch (err) {
          console.error("[OfflineTeacherAnalytics] API fetch failed:", err);
          // If API fails but we have offline data, use it (already shown)
          if (!offlineLoaded) {
            setError("Failed to load data. Please check your connection.");
            setLoading(false);
          } else {
            console.log("[OfflineTeacherAnalytics] Using offline data as fallback");
          }
        }
      } else {
        // Offline mode - load from Dexie
        console.log("[OfflineTeacherAnalytics] Offline mode - loading from DB");
        if (!offlineLoaded) {
          setError("No offline data available. Please connect to the internet.");
          setLoading(false);
        } else {
          console.log("[OfflineTeacherAnalytics] Loaded from offline DB successfully");
        }
      }
    } catch (err) {
      console.error("[OfflineTeacherAnalytics] Sync error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load analytics"
      );
      setLoading(false);
    } finally {
      setLoading(false);
    }
  }, [isOnline, getUserId, fetchFromAPI, loadFromOffline, saveToOffline]);

  // Initial load - always try to load offline data first for fast display
  useEffect(() => {
    const loadOfflineDataFirst = async () => {
      try {
        // Try to load from offline cache immediately (fast display)
        const userId = localStorage.getItem("teacher_user_id");
        if (userId) {
          const loaded = await loadFromOffline(userId);
          if (loaded) {
            setLoading(false);
            console.log("[OfflineTeacherAnalytics] Loaded offline data on mount - showing immediately");
            // Still call syncData in background to update with fresh data if online
            if (navigator.onLine) {
              syncData();
            }
            return;
          }
        }
        
        // If no userId-specific data, try to load from any existing data
        const allOfflineData = await teacherDb.analytics.toArray();
        if (allOfflineData.length > 0) {
          const firstData = allOfflineData[0];
          const {
            studentsCount,
            lessonsCount,
            quizzesCount,
            attendanceRate,
            attendanceStats,
            quizStatistics,
            attendanceTrend,
            quizPerformanceTrend,
            activityData,
          } = firstData;

          setAnalytics({
            studentsCount,
            lessonsCount,
            quizzesCount,
            attendanceRate,
            attendanceStats,
            quizStatistics,
            attendanceTrend,
            quizPerformanceTrend,
            activityData,
          });
          setLoading(false);
          console.log("[OfflineTeacherAnalytics] Loaded offline data on mount (no userId) - showing immediately");
          // Still call syncData in background to update with fresh data if online
          if (navigator.onLine) {
            syncData();
          }
          return;
        }
      } catch (err) {
        console.error("[OfflineTeacherAnalytics] Error loading offline data on mount:", err);
      }
      
      // If no offline data found, call syncData (will fetch from API)
      syncData();
    };
    
    loadOfflineDataFirst();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Auto-sync when coming back online
  useEffect(() => {
    if (isOnline && !loading) {
      syncData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOnline]);

  return {
    analytics,
    loading,
    error,
    isOnline,
    isOffline,
    refetch: syncData,
  };
}


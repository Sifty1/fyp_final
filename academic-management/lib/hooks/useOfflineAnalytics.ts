"use client";

import { useEffect, useState, useCallback } from "react";
import { db, type OfflineAnalytics } from "@/lib/db/offline-db";
import { createClient } from "@/lib/supabase/client";

interface Analytics {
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
}

export function useOfflineAnalytics() {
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
    const storedUserId = localStorage.getItem("student_user_id");
    if (storedUserId) {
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
          localStorage.setItem("student_user_id", user.id);
          return user.id;
        }
      } catch (err) {
        console.error("Error getting user ID from Supabase:", err);
      }
    }

    // If offline and no stored ID, try to get from any existing offline data
    if (!navigator.onLine) {
      try {
        const allOfflineData = await db.analytics.toArray();
        if (allOfflineData.length > 0) {
          const userId = allOfflineData[0].userId;
          localStorage.setItem("student_user_id", userId);
          return userId;
        }
      } catch (err) {
        console.error("Error getting user ID from offline data:", err);
      }
    }

    return null;
  }, []);

  // Load analytics from offline database
  const loadFromOffline = useCallback(async (userId: string) => {
    try {
      console.log("[OfflineAnalytics] Loading from offline DB for user:", userId);
      const offlineData = await db.analytics
        .where("userId")
        .equals(userId)
        .first();

      if (offlineData) {
        console.log("[OfflineAnalytics] Found offline data");
        const {
          lessonsCount,
          quizzesCount,
          attendanceRate,
          averageScore,
          totalQuizAttempts,
          attendanceStats,
          attendanceTrend,
          quizPerformanceTrend,
          recentQuizzes,
          availableLessons,
        } = offlineData;

        setAnalytics({
          lessonsCount,
          quizzesCount,
          attendanceRate,
          averageScore,
          totalQuizAttempts,
          attendanceStats,
          attendanceTrend,
          quizPerformanceTrend,
          recentQuizzes,
          availableLessons,
        });
        return true;
      } else {
        console.log("[OfflineAnalytics] No offline data found");
        return false;
      }
    } catch (err) {
      console.error("[OfflineAnalytics] Error loading from offline DB:", err);
      return false;
    }
  }, []);

  // Save analytics to offline database
  const saveToOffline = useCallback(
    async (userId: string, data: Analytics) => {
      try {
        console.log("[OfflineAnalytics] Saving to offline DB");
        
        // Delete existing data for this user
        await db.analytics
          .where("userId")
          .equals(userId)
          .delete();

        // Add new data
        await db.analytics.add({
          userId,
          ...data,
          lastSynced: new Date().toISOString(),
        });
        console.log("[OfflineAnalytics] Successfully saved to offline DB");
      } catch (err) {
        console.error("[OfflineAnalytics] Error saving to offline DB:", err);
        throw err; // Re-throw to handle in calling function
      }
    },
    []
  );

  // Fetch analytics from API
  const fetchFromAPI = useCallback(async () => {
    try {
      const res = await fetch("/api/student/analytics", {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch analytics");
      }

      const result = await res.json();
      return result.analytics as Analytics;
    } catch (err) {
      console.error("Error fetching from API:", err);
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
          console.log("[OfflineAnalytics] No user ID, trying to load from any offline data...");
          try {
            const allOfflineData = await db.analytics.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];
              console.log("[OfflineAnalytics] Found offline data without user ID");
              const {
                lessonsCount,
                quizzesCount,
                attendanceRate,
                averageScore,
                totalQuizAttempts,
                attendanceStats,
                attendanceTrend,
                quizPerformanceTrend,
                recentQuizzes,
                availableLessons,
              } = firstData;
              
              setAnalytics({
                lessonsCount,
                quizzesCount,
                attendanceRate,
                averageScore,
                totalQuizAttempts,
                attendanceStats,
                attendanceTrend,
                quizPerformanceTrend,
                recentQuizzes,
                availableLessons,
              });
              setLoading(false);
              return;
            }
          } catch (err) {
            console.error("[OfflineAnalytics] Error loading from offline data:", err);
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
        console.log("[OfflineAnalytics] Showing offline data immediately");
      }

      // If online, fetch from API and update in the background
      if (isOnline) {
        try {
          console.log("[OfflineAnalytics] Fetching from API...");
          const apiData = await fetchFromAPI();
          console.log("[OfflineAnalytics] Fetched from API");
          
          // Save to offline database
          await saveToOffline(userId, apiData);
          console.log("[OfflineAnalytics] Saved to offline DB");
          
          // Update state with fresh data
          setAnalytics(apiData);
          console.log("[OfflineAnalytics] State updated with API data");
        } catch (err) {
          console.error("[OfflineAnalytics] API fetch failed:", err);
          // If API fails but we have offline data, use it (already shown)
          if (!offlineLoaded) {
            setError("Failed to load data. Please check your connection.");
            setLoading(false);
          } else {
            console.log("[OfflineAnalytics] Using offline data as fallback");
          }
        }
      } else {
        // Offline mode - load from Dexie
        console.log("[OfflineAnalytics] Offline mode - loading from DB");
        if (!offlineLoaded) {
          setError("No offline data available. Please connect to the internet.");
          setLoading(false);
        } else {
          console.log("[OfflineAnalytics] Loaded from offline DB successfully");
        }
      }
    } catch (err) {
      console.error("[OfflineAnalytics] Sync error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load analytics"
      );
      setLoading(false);
    } finally {
      setLoading(false);
    }
  }, [isOnline, getUserId, fetchFromAPI, loadFromOffline, saveToOffline]);

  // Initial load - load immediately from offline if offline
  useEffect(() => {
    // If offline, try to load immediately from Dexie
    if (!navigator.onLine) {
      const loadOfflineData = async () => {
        try {
          const userId = localStorage.getItem("student_user_id");
          if (userId) {
            const loaded = await loadFromOffline(userId);
            if (loaded) {
              setLoading(false);
              console.log("[OfflineAnalytics] Loaded offline data on mount");
              return; // Don't call syncData if we already loaded
            }
          } else {
            // Try to load from any existing data
            const allOfflineData = await db.analytics.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];
              const {
                lessonsCount,
                quizzesCount,
                attendanceRate,
                averageScore,
                totalQuizAttempts,
                attendanceStats,
                attendanceTrend,
                quizPerformanceTrend,
                recentQuizzes,
                availableLessons,
              } = firstData;
              
              setAnalytics({
                lessonsCount,
                quizzesCount,
                attendanceRate,
                averageScore,
                totalQuizAttempts,
                attendanceStats,
                attendanceTrend,
                quizPerformanceTrend,
                recentQuizzes,
                availableLessons,
              });
              setLoading(false);
              console.log("[OfflineAnalytics] Loaded offline data on mount (no userId)");
              return; // Don't call syncData if we already loaded
            }
          }
        } catch (err) {
          console.error("[OfflineAnalytics] Error loading offline data on mount:", err);
        }
      };
      loadOfflineData().then(() => {
        // Still call syncData to ensure everything is synced
        syncData();
      });
    } else {
      // Always sync data (will load from offline first, then fetch from API if online)
      syncData();
    }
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


"use client";

import { useEffect, useState, useCallback } from "react";
import { db, type OfflineLesson, type LessonAttachmentType } from "@/lib/db/offline-db";
import { createClient } from "@/lib/supabase/client";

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

export function useOfflineLessons() {
  const [lessons, setLessons] = useState<Lesson[]>([]);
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
      console.log("[OfflineLessons] Using stored user ID from localStorage:", storedUserId);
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
          console.log("[OfflineLessons] Stored user ID in localStorage:", user.id);
          return user.id;
        }
      } catch (err) {
        console.error("[OfflineLessons] Error getting user ID from Supabase:", err);
      }
    }

    // If offline and no stored ID, try to get from any existing offline data
    if (!navigator.onLine) {
      try {
        const allOfflineData = await db.lessons.toArray();
        if (allOfflineData.length > 0) {
          const userId = allOfflineData[0].userId;
          console.log("[OfflineLessons] Using user ID from existing offline data:", userId);
          localStorage.setItem("student_user_id", userId);
          return userId;
        }
      } catch (err) {
        console.error("[OfflineLessons] Error getting user ID from offline data:", err);
      }
    }

    return null;
  }, []);

  // Load lessons from offline database
  const loadFromOffline = useCallback(async (userId: string) => {
    try {
      console.log("[OfflineLessons] Loading from offline DB for user:", userId);
      const offlineData = await db.lessons
        .where("userId")
        .equals(userId)
        .first();

      if (offlineData && offlineData.lessons && offlineData.lessons.length > 0) {
        console.log("[OfflineLessons] Found offline data:", offlineData.lessons.length, "lessons");
        setLessons(offlineData.lessons);
        return true;
      } else {
        console.log("[OfflineLessons] No offline data found");
        return false;
      }
    } catch (err) {
      console.error("[OfflineLessons] Error loading lessons from offline DB:", err);
      return false;
    }
  }, []);

  // Save lessons to offline database
  const saveToOffline = useCallback(
    async (userId: string, data: Lesson[]) => {
      try {
        console.log("[OfflineLessons] Saving to offline DB:", data.length, "lessons");
        
        // Delete existing data for this user
        await db.lessons
          .where("userId")
          .equals(userId)
          .delete();

        // Add new data
        if (data.length > 0) {
          await db.lessons.add({
            userId,
            lessons: data,
            lastSynced: new Date().toISOString(),
          });
          console.log("[OfflineLessons] Successfully saved to offline DB");
        } else {
          console.log("[OfflineLessons] No lessons to save");
        }
      } catch (err) {
        console.error("[OfflineLessons] Error saving lessons to offline DB:", err);
        throw err; // Re-throw to handle in calling function
      }
    },
    []
  );

  // Fetch lessons from API
  const fetchFromAPI = useCallback(async () => {
    try {
      const res = await fetch("/api/student/lessons", {
        cache: "no-store",
      });

      if (!res.ok) {
        throw new Error("Failed to fetch lessons");
      }

      const result = await res.json();
      return (result.lessons || []) as Lesson[];
    } catch (err) {
      console.error("Error fetching lessons from API:", err);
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
          console.log("[OfflineLessons] No user ID, trying to load from any offline data...");
          try {
            const allOfflineData = await db.lessons.toArray();
            if (allOfflineData.length > 0) {
              const firstData = allOfflineData[0];
              console.log("[OfflineLessons] Found offline data without user ID:", firstData.lessons.length, "lessons");
              setLessons(firstData.lessons);
              setLoading(false);
              return;
            }
          } catch (err) {
            console.error("[OfflineLessons] Error loading from offline data:", err);
          }
        }
        
        // Only show error if online (offline should work with cached data)
        if (isOnline) {
          setError("User not authenticated");
        } else {
          setError("No offline lessons available. Please connect to the internet.");
        }
        setLoading(false);
        return;
      }

      // Always try to load from offline first (for fast display)
      const offlineLoaded = await loadFromOffline(userId);

      // If online, fetch from API and update
      if (isOnline) {
        try {
          console.log("[OfflineLessons] Fetching from API...");
          const apiData = await fetchFromAPI();
          console.log("[OfflineLessons] Fetched from API:", apiData.length, "lessons");
          
          // Save to offline database
          await saveToOffline(userId, apiData);
          console.log("[OfflineLessons] Saved to offline DB");
          
          // Update state with fresh data
          setLessons(apiData);
          console.log("[OfflineLessons] State updated with API data");
        } catch (err) {
          console.error("[OfflineLessons] API fetch failed:", err);
          // If API fails but we have offline data, use it
          if (!offlineLoaded) {
            setError("Failed to load lessons. Please check your connection.");
          } else {
            console.log("[OfflineLessons] Using offline data as fallback");
          }
        }
      } else {
        // Offline mode - load from Dexie
        console.log("[OfflineLessons] Offline mode - loading from DB");
        if (!offlineLoaded) {
          setError("No offline lessons available. Please connect to the internet.");
          setLessons([]);
        } else {
          console.log("[OfflineLessons] Loaded from offline DB successfully");
        }
      }
    } catch (err) {
      console.error("[OfflineLessons] Sync error:", err);
      setError(
        err instanceof Error ? err.message : "Failed to load lessons"
      );
    } finally {
      setLoading(false);
    }
  }, [isOnline, getUserId, fetchFromAPI, loadFromOffline, saveToOffline]);

  // Initial load
  useEffect(() => {
    syncData();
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
    lessons,
    loading,
    error,
    isOnline,
    isOffline,
    refetch: syncData,
  };
}


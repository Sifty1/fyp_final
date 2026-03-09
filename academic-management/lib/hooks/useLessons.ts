"use client"

import { useEffect, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"

interface Lesson {
  id: string;
  title: string;
  content: string;
  attachments: any[];
  created_at: string;
  teacher_id: string;
  profiles?: {
    id: string;
    full_name: string;
    email: string;
  };
}

export function useLessons(teacherId?: string) {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchLessons = async () => {
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        )
        const query = supabase.from("lessons").select("*")
        if (teacherId) {
          query.eq("teacher_id", teacherId)
        }
        const { data } = await query
        setLessons(data || [])
      } catch (error) {
        console.error("Error fetching lessons:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchLessons()
  }, [teacherId])

  return { lessons, loading }
}

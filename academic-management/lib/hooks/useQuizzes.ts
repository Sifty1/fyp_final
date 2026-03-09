"use client"

import { useEffect, useState } from "react"
import { createBrowserClient } from "@supabase/ssr"

interface Quiz {
  id: string;
  title: string;
  description: string;
  questions: any[];
  created_at: string;
  teacher_id: string;
  profiles?: {
    id: string;
    full_name: string;
    email: string;
  };
}

export function useQuizzes(teacherId?: string) {
  const [quizzes, setQuizzes] = useState<Quiz[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchQuizzes = async () => {
      try {
        const supabase = createBrowserClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        )
        const query = supabase.from("quizzes").select("*")
        if (teacherId) {
          query.eq("teacher_id", teacherId)
        }
        const { data } = await query
        setQuizzes(data || [])
      } catch (error) {
        console.error("Error fetching quizzes:", error)
      } finally {
        setLoading(false)
      }
    }
    fetchQuizzes()
  }, [teacherId])

  return { quizzes, loading }
}

import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role, added_by")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "student") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Get lessons from this student's teacher
    const teacherId = profile.added_by;

    if (!teacherId) {
      return NextResponse.json({ lessons: [] });
    }

    // Get lessons with teacher info
    const { data: lessons, error } = await supabase
      .from("lessons")
      .select(
        `
        *,
        profiles:teacher_id(
          id,
          full_name,
          email
        )
      `
      )
      .eq("teacher_id", teacherId)
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json(
        { error: error.message?.trim() || "Failed to fetch lessons. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json({ lessons: lessons || [] });
  } catch (error) {
    console.error("Error fetching lessons:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while fetching lessons";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

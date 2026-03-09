import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()

    const {
      data: { user },
    } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }

    const { data: lessons, error } = await supabase
      .from("lessons")
      .select("*")
      .eq("teacher_id", user.id)
      .order("created_at", { ascending: false })

    if (error) {
      return NextResponse.json(
        { error: error.message?.trim() || "Failed to fetch lessons. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json({ lessons: lessons || [] })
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

export async function POST(request: NextRequest) {
  const supabase = await createClient()
  const { title, content, attachments } = await request.json()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const { data: lesson, error } = await supabase.from("lessons").insert({
    teacher_id: user.id,
    title,
    content,
    attachments: attachments || [],
  })

  if (error) {
    return NextResponse.json(
      { error: error.message?.trim() || "Failed to create lesson. Please try again." },
      { status: 400 }
    );
  }

  return NextResponse.json({ lesson }, { status: 201 })
}

export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { id, title, content, attachments } = await request.json();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    if (!id || !title || !content) {
      return NextResponse.json(
        { error: "Lesson ID, title, and content are required" },
        { status: 400 }
      );
    }

    // Verify the lesson belongs to the teacher
    const { data: existingLesson } = await supabase
      .from("lessons")
      .select("teacher_id")
      .eq("id", id)
      .single();

    if (!existingLesson) {
      return NextResponse.json({ error: "Lesson not found" }, { status: 404 });
    }

    if (existingLesson.teacher_id !== user.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Update the lesson
    const { data: lesson, error } = await supabase
      .from("lessons")
      .update({
        title,
        content,
        attachments: attachments || [],
      })
      .eq("id", id)
      .eq("teacher_id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json(
        { error: error.message?.trim() || "Failed to update lesson. Please try again." },
        { status: 400 }
      );
    }

    return NextResponse.json({ lesson }, { status: 200 });
  } catch (error) {
    console.error("Error updating lesson:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while updating the lesson";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient()
  const { searchParams } = new URL(request.url)
  const lessonId = searchParams.get("id")

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  await supabase.from("lessons").delete().eq("id", lessonId).eq("teacher_id", user.id)

  return NextResponse.json({ success: true })
}

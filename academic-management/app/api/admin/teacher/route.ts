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
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch all teachers with their stats
    const { data: teachers, error } = await supabase
      .from("profiles")
      .select(
        `
        id,
        full_name,
        email,
        created_at,
        added_by
      `
      )
      .eq("role", "teacher")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Get stats for each teacher
    const teachersWithStats = await Promise.all(
      (teachers || []).map(async (teacher) => {
        const [studentsCount, lessonsCount] = await Promise.all([
          supabase
            .from("profiles")
            .select("*", { count: "exact", head: true })
            .eq("role", "student")
            .eq("added_by", teacher.id),
          supabase
            .from("lessons")
            .select("*", { count: "exact", head: true })
            .eq("teacher_id", teacher.id),
        ]);

        return {
          ...teacher,
          students_count: studentsCount.count || 0,
          lessons_count: lessonsCount.count || 0,
        };
      })
    );

    return NextResponse.json({ teachers: teachersWithStats });
  } catch (error) {
    console.error("Error fetching teachers:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { email, full_name, password } = await request.json();

    // Validate input
    if (!email || !full_name || !password) {
      return NextResponse.json(
        {
          error:
            "Missing required fields: email, full_name, and password are required",
        },
        { status: 400 }
      );
    }

    // Validate password length (Supabase minimum is 6 characters)
    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long" },
        { status: 400 }
      );
    }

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

    if (profile?.role !== "admin") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Create admin client with service role key for admin operations
    const { createClient: createAdminClient } = await import(
      "@supabase/supabase-js"
    );
    const adminClient = createAdminClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    const { data: teacher, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        user_metadata: { full_name },
        email_confirm: true,
      });

    if (createError) {
      console.error("Error creating teacher:", createError);
      return NextResponse.json(
        { error: createError.message || "Failed to create teacher account" },
        { status: 400 }
      );
    }

    if (!teacher?.user) {
      return NextResponse.json(
        { error: "Failed to create teacher: No user returned" },
        { status: 400 }
      );
    }

    // Insert profile
    const { error: profileError } = await supabase.from("profiles").insert({
      id: teacher.user.id,
      full_name,
      email,
      role: "teacher",
      added_by: user.id,
    });

    if (profileError) {
      console.error("Error creating profile:", profileError);
      // Try to clean up the auth user if profile creation fails
      await adminClient.auth.admin.deleteUser(teacher.user.id);
      return NextResponse.json(
        { error: profileError.message || "Failed to create teacher profile" },
        { status: 400 }
      );
    }

    // Log activity
    await supabase.from("activity_logs").insert({
      actor_id: user.id,
      actor_role: "admin",
      action: "CREATE",
      entity: "teacher",
      metadata: { teacher_id: teacher.user.id, email, full_name },
    });

    return NextResponse.json({ teacher: teacher.user }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error creating teacher:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "An unexpected error occurred while creating the teacher",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const teacherId = searchParams.get("id");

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

  if (profile?.role !== "admin") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await supabase.auth.admin.deleteUser(teacherId!);
  await supabase.from("profiles").delete().eq("id", teacherId);

  await supabase.from("activity_logs").insert({
    actor_id: user.id,
    actor_role: "admin",
    action: "DELETE",
    entity: "teacher",
    metadata: { teacher_id: teacherId },
  });

  return NextResponse.json({ success: true });
}

import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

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

    if (profile?.role !== "teacher") {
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

    const { data: student, error: createError } =
      await adminClient.auth.admin.createUser({
        email,
        password,
        user_metadata: { full_name },
        email_confirm: true,
      });

    if (createError) {
      console.error("Error creating student:", createError);
      return NextResponse.json(
        { error: createError.message?.trim() || "Failed to create student account. Please try again." },
        { status: 400 }
      );
    }

    if (!student?.user) {
      return NextResponse.json(
        { error: "Failed to create student: No user returned" },
        { status: 400 }
      );
    }

    // Insert profile
    const { error: profileError } = await supabase.from("profiles").insert({
      id: student.user.id,
      full_name,
      email,
      role: "student",
      added_by: user.id,
    });

    if (profileError) {
      console.error("Error creating profile:", profileError);
      // Try to clean up the auth user if profile creation fails
      await adminClient.auth.admin.deleteUser(student.user.id);
      return NextResponse.json(
        { error: profileError.message?.trim() || "Failed to create student profile. Please try again." },
        { status: 400 }
      );
    }

    // Log activity
    await supabase.from("activity_logs").insert({
      actor_id: user.id,
      actor_role: "teacher",
      action: "CREATE",
      entity: "student",
      metadata: { student_id: student.user.id, email, full_name },
    });

    return NextResponse.json({ student: student.user }, { status: 201 });
  } catch (error) {
    console.error("Unexpected error creating student:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while creating the student";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const studentId = searchParams.get("id");

    if (!studentId) {
      return NextResponse.json(
        { error: "Student ID is required" },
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

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Verify the student was added by this teacher
    const { data: student } = await supabase
      .from("profiles")
      .select("added_by, role")
      .eq("id", studentId)
      .single();

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (student.role !== "student") {
      return NextResponse.json(
        { error: "Can only delete students" },
        { status: 403 }
      );
    }

    if (student.added_by !== user.id) {
      return NextResponse.json(
        { error: "Can only delete your own students" },
        { status: 403 }
      );
    }

    // Create admin client for user deletion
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

    // Delete from auth
    const { error: deleteError } = await adminClient.auth.admin.deleteUser(
      studentId
    );

    if (deleteError) {
      console.error("Error deleting student from auth:", deleteError);
      return NextResponse.json(
        { error: deleteError.message?.trim() || "Failed to delete student. Please try again." },
        { status: 400 }
      );
    }

    // Delete from profiles
    const { error: profileDeleteError } = await supabase
      .from("profiles")
      .delete()
      .eq("id", studentId);

    if (profileDeleteError) {
      console.error("Error deleting profile:", profileDeleteError);
      return NextResponse.json(
        { error: profileDeleteError.message?.trim() || "Failed to delete profile. Please try again." },
        { status: 400 }
      );
    }

    // Log activity
    await supabase.from("activity_logs").insert({
      actor_id: user.id,
      actor_role: "teacher",
      action: "DELETE",
      entity: "student",
      metadata: { student_id: studentId },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Unexpected error deleting student:", error);
    const errorMessage = error instanceof Error && error.message?.trim()
      ? error.message.trim()
      : "An unexpected error occurred while deleting the student";
    return NextResponse.json(
      { error: errorMessage },
      { status: 500 }
    );
  }
}

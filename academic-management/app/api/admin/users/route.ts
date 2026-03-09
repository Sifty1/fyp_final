import { createClient } from "@/lib/supabase/server";
import { type NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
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

  const { data: users, error } = await supabase
    .from("profiles")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ users: users || [] });
}

export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get("id");

  if (!userId) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 });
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

  // Prevent deleting admin users
  const { data: targetUser } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", userId)
    .single();

  if (targetUser?.role === "admin") {
    return NextResponse.json(
      { error: "Cannot delete admin users" },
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
    userId
  );

  if (deleteError) {
    console.error("Error deleting user from auth:", deleteError);
    return NextResponse.json(
      { error: deleteError.message || "Failed to delete user" },
      { status: 400 }
    );
  }

  // Delete from profiles
  const { error: profileDeleteError } = await supabase
    .from("profiles")
    .delete()
    .eq("id", userId);

  if (profileDeleteError) {
    console.error("Error deleting profile:", profileDeleteError);
    return NextResponse.json(
      { error: profileDeleteError.message || "Failed to delete profile" },
      { status: 400 }
    );
  }

  // Log activity
  await supabase.from("activity_logs").insert({
    actor_id: user.id,
    actor_role: "admin",
    action: "DELETE",
    entity: "user",
    metadata: { user_id: userId },
  });

  return NextResponse.json({ success: true });
}

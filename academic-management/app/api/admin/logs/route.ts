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

    const { data: logs, error } = await supabase
      .from("activity_logs")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Get all actor IDs and entity IDs from metadata
    const actorIds = [
      ...new Set((logs || []).map((log) => log.actor_id).filter(Boolean)),
    ];
    const entityIds = new Set<string>();

    (logs || []).forEach((log) => {
      if (log.metadata) {
        const metadata = log.metadata as any;
        if (metadata.teacher_id) entityIds.add(metadata.teacher_id);
        if (metadata.student_id) entityIds.add(metadata.student_id);
        if (metadata.user_id) entityIds.add(metadata.user_id);
      }
    });

    // Fetch actor profiles
    const { data: actorProfiles } =
      actorIds.length > 0
        ? await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", actorIds)
        : { data: [] };

    // Fetch entity profiles
    const { data: entityProfiles } =
      entityIds.size > 0
        ? await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", Array.from(entityIds))
        : { data: [] };

    // Create lookup maps
    const actorMap = new Map(
      (actorProfiles || []).map((profile) => [profile.id, profile])
    );
    const entityMap = new Map(
      (entityProfiles || []).map((profile) => [profile.id, profile])
    );

    // Enrich logs with actor and entity details
    const enrichedLogs = (logs || []).map((log) => {
      // Get actor details (who performed the action)
      const actorProfile = log.actor_id ? actorMap.get(log.actor_id) : null;
      const actorDetails = actorProfile
        ? {
            name: actorProfile.full_name,
            email: actorProfile.email,
          }
        : null;

      // Get entity details (who was added/created/deleted)
      let entityDetails = null;
      if (log.metadata) {
        const metadata = log.metadata as any;

        // Find entity ID from metadata
        let entityId = null;
        if (metadata.teacher_id) entityId = metadata.teacher_id;
        else if (metadata.student_id) entityId = metadata.student_id;
        else if (metadata.user_id) entityId = metadata.user_id;

        if (entityId) {
          const entityProfile = entityMap.get(entityId);
          if (entityProfile) {
            entityDetails = {
              name: entityProfile.full_name,
              email: entityProfile.email || metadata.email,
            };
          } else if (metadata.email) {
            // Fallback if profile not found but email exists in metadata
            entityDetails = {
              name: metadata.full_name || metadata.email,
              email: metadata.email,
            };
          }
        } else if (metadata.email) {
          // Fallback if no entity ID but email exists
          entityDetails = {
            name: metadata.full_name || metadata.email,
            email: metadata.email,
          };
        }
      }

      return {
        ...log,
        actor_details: actorDetails,
        entity_details: entityDetails,
      };
    });

    return NextResponse.json({ logs: enrichedLogs });
  } catch (error) {
    console.error("Error fetching logs:", error);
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

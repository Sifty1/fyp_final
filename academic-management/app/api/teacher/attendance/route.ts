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

    if (profile?.role !== "teacher") {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    // Fetch attendance records for this teacher
    const { data: attendanceRecords, error } = await supabase
      .from("attendance")
      .select(
        `
        id,
        student_id,
        date,
        status,
        method,
        created_at
      `
      )
      .eq("teacher_id", user.id)
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    // Get unique student IDs
    const studentIds = [
      ...new Set(
        (attendanceRecords || []).map((record: any) => record.student_id)
      ),
    ];

    // Fetch student profiles
    const { data: studentProfiles } =
      studentIds.length > 0
        ? await supabase
            .from("profiles")
            .select("id, full_name, email")
            .in("id", studentIds)
        : { data: [] };

    // Create a map for quick lookup
    const profileMap = new Map(
      (studentProfiles || []).map((profile: any) => [profile.id, profile])
    );

    // Format the data to include student info
    const formattedRecords = (attendanceRecords || []).map((record: any) => {
      const profile = profileMap.get(record.student_id);
      return {
        id: record.id,
        student_id: record.student_id,
        student_name: profile?.full_name || "Unknown",
        student_email: profile?.email || "",
        date: record.date,
        status: record.status,
        method: record.method,
        created_at: record.created_at,
      };
    });

    return NextResponse.json({ records: formattedRecords });
  } catch (error) {
    console.error("Error fetching attendance records:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 }
    );
  }
}

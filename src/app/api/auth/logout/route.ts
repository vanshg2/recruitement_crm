import { NextResponse } from "next/server";
import { clearSession, getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST() {
  try {
    const session = await getSession();
    if (session) {
      await db.activityLog.create({
        data: {
          userId: session.id,
          action: "LOGOUT",
          entityType: "user",
          entityId: session.id,
          details: `User ${session.username} logged out`,
        },
      });
    }

    await clearSession();
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Logout API Error:", error);
    return NextResponse.json({ error: "Failed to logout" }, { status: 500 });
  }
}

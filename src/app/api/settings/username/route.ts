import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession, verifyPassword, setSession } from "@/lib/auth";

export async function PUT(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { currentPassword, newUsername } = await req.json();

    if (!currentPassword || !newUsername) {
      return NextResponse.json({ error: "Please fill all fields." }, { status: 400 });
    }

    const user = await db.user.findUnique({
      where: { id: session.id },
    });

    if (!user) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isMatch = await verifyPassword(currentPassword, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json({ error: "Current password is incorrect." }, { status: 400 });
    }

    // Check if new username already taken
    const existing = await db.user.findFirst({
      where: {
        username: newUsername.trim(),
        id: { not: user.id },
      },
    });

    if (existing) {
      return NextResponse.json({ error: "Username is already taken." }, { status: 400 });
    }

    const updatedUser = await db.user.update({
      where: { id: user.id },
      data: { username: newUsername.trim() },
    });

    await setSession({
      id: updatedUser.id,
      username: updatedUser.username,
      fullName: updatedUser.fullName,
      email: updatedUser.email,
      role: updatedUser.role as any,
      recruiterId: session.recruiterId,
    });

    return NextResponse.json({ success: true, message: "Username updated successfully!" });
  } catch (error) {
    console.error("Username change error:", error);
    return NextResponse.json({ error: "Failed to update username" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { verifyPassword, setSession } from "@/lib/auth";
import { seedDatabaseIfEmpty } from "@/lib/seed";

export async function POST(req: Request) {
  try {
    await seedDatabaseIfEmpty();

    const { username, password } = await req.json();

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username and password are required" },
        { status: 400 }
      );
    }

    const user = await db.user.findFirst({
      where: {
        username: username.trim(),
        isActive: true,
      },
      include: {
        recruiterProfile: true,
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    const isMatch = await verifyPassword(password, user.passwordHash);
    if (!isMatch) {
      return NextResponse.json(
        { error: "Invalid username or password" },
        { status: 401 }
      );
    }

    // Update last login
    await db.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Create Activity log
    await db.activityLog.create({
      data: {
        userId: user.id,
        action: "LOGIN",
        entityType: "user",
        entityId: user.id,
        details: `User ${user.username} logged in`,
      },
    });

    await setSession({
      id: user.id,
      username: user.username,
      fullName: user.fullName,
      email: user.email,
      role: user.role as "admin" | "recruiter" | "manager",
      recruiterId: user.recruiterProfile?.id ?? null,
    });

    return NextResponse.json({ success: true, role: user.role });
  } catch (error) {
    console.error("Login API Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

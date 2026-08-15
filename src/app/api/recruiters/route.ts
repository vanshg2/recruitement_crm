import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession, hashPassword } from "@/lib/auth";
import { notifyCrmUpdate } from "@/lib/events";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session || (session.role !== "admin" && session.role !== "manager")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
    }

    const { username, password, fullName, email, phone, department, specialization, targetMonthly } =
      await req.json();

    if (!username || !password || !fullName || !email) {
      return NextResponse.json({ error: "All required fields must be filled." }, { status: 400 });
    }

    // Check unique username & email
    const existing = await db.user.findFirst({
      where: {
        OR: [{ username: username.trim() }, { email: email.trim() }],
      },
    });

    if (existing) {
      return NextResponse.json({ error: "Username or Email already exists." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);

    // Generate Employee ID
    const count = await db.recruiter.count();
    const employeeId = `REC${String(count + 1).padStart(3, "0")}`;

    const user = await db.user.create({
      data: {
        username: username.trim(),
        email: email.trim(),
        passwordHash,
        fullName: fullName.trim(),
        role: "recruiter",
        phone: phone?.trim() || null,
        isActive: true,
        recruiterProfile: {
          create: {
            employeeId,
            department: department?.trim() || "General Recruitment",
            specialization: specialization?.trim() || null,
            targetMonthly: parseInt(targetMonthly) || 0,
            joiningDate: new Date(),
          },
        },
      },
    });

    notifyCrmUpdate("RECRUITER_CREATED", { id: user.id, username: user.username });

    return NextResponse.json({ success: true, user });
  } catch (error) {
    console.error("Add Recruiter Error:", error);
    return NextResponse.json({ error: "Failed to add recruiter" }, { status: 500 });
  }
}

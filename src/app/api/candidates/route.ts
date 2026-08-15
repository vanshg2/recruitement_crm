import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { notifyCrmUpdate } from "@/lib/events";

export async function GET(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = session.role === "admin" || session.role === "manager";

    const { searchParams } = new URL(req.url);
    const search = searchParams.get("search") || "";
    const status = searchParams.get("status") || "";
    const paymentStatus = searchParams.get("paymentStatus") || "";
    const companyId = searchParams.get("companyId");
    const recruiterId = searchParams.get("recruiterId");

    const where: any = {};

    if (recruiterId) {
      where.recruiterId = parseInt(recruiterId);
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { phone: { contains: search } },
        { email: { contains: search } },
        { candidateId: { contains: search } },
        { designation: { contains: search } },
        { company: { name: { contains: search } } },
      ];
    }

    if (status) where.status = status;
    if (paymentStatus && isAdmin) where.paymentStatus = paymentStatus;
    if (companyId) where.companyId = parseInt(companyId);

    const rawCandidates = await db.candidate.findMany({
      where,
      include: {
        company: true,
        recruiter: {
          include: { user: true },
        },
        timeline: {
          orderBy: { eventDate: "desc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const candidates = rawCandidates.map((c) => ({
      ...c,
      paymentAmount: isAdmin ? c.paymentAmount : 0, // Conceal financial rates from recruiters
    }));

    return NextResponse.json({ candidates });
  } catch (error) {
    console.error("Candidates GET error:", error);
    return NextResponse.json({ error: "Failed to fetch candidates" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = session.role === "admin" || session.role === "manager";
    const data = await req.json();

    if (!data.name || !data.phone) {
      return NextResponse.json({ error: "Name and Phone are required." }, { status: 400 });
    }

    // Auto-assign logged in recruiter if non-admin
    const recruiterId = isAdmin
      ? (data.recruiterId ? parseInt(data.recruiterId) : null)
      : (session.recruiterId || null);

    // Generate Candidate ID
    const count = await db.candidate.count();
    const candidateId = `CND${String(count + 1001).padStart(5, "0")}`;

    const candidate = await db.candidate.create({
      data: {
        candidateId,
        name: data.name.trim(),
        phone: data.phone.trim(),
        alternatePhone: data.alternatePhone?.trim() || null,
        email: data.email?.trim() || null,
        companyId: data.companyId ? parseInt(data.companyId) : null,
        recruiterId,
        designation: data.designation?.trim() || null,
        ctc: data.ctc ? parseFloat(data.ctc) : 0,
        selectionDate: data.selectionDate ? new Date(data.selectionDate) : null,
        joiningDate: data.joiningDate ? new Date(data.joiningDate) : null,
        expectedJoiningDate: data.expectedJoiningDate ? new Date(data.expectedJoiningDate) : null,
        status: data.status || "Selected",
        paymentStatus: isAdmin ? (data.paymentStatus || "Pending") : "Pending",
        paymentAmount: isAdmin ? (data.paymentAmount ? parseFloat(data.paymentAmount) : 0) : 0,
        paymentReceivedDate: isAdmin && data.paymentReceivedDate ? new Date(data.paymentReceivedDate) : null,
        invoiceNumber: isAdmin ? (data.invoiceNumber?.trim() || null) : null,
        invoiceDate: isAdmin && data.invoiceDate ? new Date(data.invoiceDate) : null,
        notes: data.notes?.trim() || null,
      },
      include: {
        company: true,
        recruiter: { include: { user: true } },
      },
    });

    // Add timeline
    await db.candidateTimeline.create({
      data: {
        candidateId: candidate.id,
        eventType: "CREATED",
        title: "Candidate Added",
        description: `Candidate ${candidate.name} registered into pipeline`,
        performedBy: session.fullName,
      },
    });

    // Log activity
    await db.activityLog.create({
      data: {
        userId: session.id,
        candidateId: candidate.id,
        action: "CREATE_CANDIDATE",
        entityType: "candidate",
        entityId: candidate.id,
        details: `Created candidate ${candidate.candidateId}: ${candidate.name}`,
      },
    });

    // Broadcast real-time update to all open tabs/clients
    notifyCrmUpdate("CANDIDATE_CREATED", { id: candidate.id, candidateId: candidate.candidateId });

    return NextResponse.json({ success: true, candidate });
  } catch (error) {
    console.error("Candidates POST error:", error);
    return NextResponse.json({ error: "Failed to create candidate" }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { notifyCrmUpdate } from "@/lib/events";

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const candidateId = parseInt(id);
    const data = await req.json();

    const existing = await db.candidate.findUnique({
      where: { id: candidateId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const isAdmin = session.role === "admin" || session.role === "manager";

    // Build update payload
    const updateData: any = {};

    if (data.name !== undefined) updateData.name = data.name.trim();
    if (data.phone !== undefined) updateData.phone = data.phone.trim();
    if (data.alternatePhone !== undefined) updateData.alternatePhone = data.alternatePhone?.trim() || null;
    if (data.email !== undefined) updateData.email = data.email?.trim() || null;
    if (data.companyId !== undefined) updateData.companyId = data.companyId ? parseInt(data.companyId) : null;
    if (isAdmin && data.recruiterId !== undefined) {
      updateData.recruiterId = data.recruiterId ? parseInt(data.recruiterId) : null;
    }
    if (data.designation !== undefined) updateData.designation = data.designation?.trim() || null;
    if (data.ctc !== undefined) updateData.ctc = parseFloat(data.ctc) || 0;
    if (data.selectionDate !== undefined) updateData.selectionDate = data.selectionDate ? new Date(data.selectionDate) : null;
    if (data.joiningDate !== undefined) updateData.joiningDate = data.joiningDate ? new Date(data.joiningDate) : null;
    if (data.expectedJoiningDate !== undefined) updateData.expectedJoiningDate = data.expectedJoiningDate ? new Date(data.expectedJoiningDate) : null;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.dropReason !== undefined) updateData.dropReason = data.dropReason?.trim() || null;
    if (data.notes !== undefined) updateData.notes = data.notes?.trim() || null;

    // Financial fields: Strictly Admin / Manager Only
    if (isAdmin) {
      if (data.paymentStatus !== undefined) updateData.paymentStatus = data.paymentStatus;
      if (data.paymentAmount !== undefined) updateData.paymentAmount = parseFloat(data.paymentAmount) || 0;
      if (data.paymentReceivedDate !== undefined) updateData.paymentReceivedDate = data.paymentReceivedDate ? new Date(data.paymentReceivedDate) : null;
      if (data.invoiceNumber !== undefined) updateData.invoiceNumber = data.invoiceNumber?.trim() || null;
      if (data.invoiceDate !== undefined) updateData.invoiceDate = data.invoiceDate ? new Date(data.invoiceDate) : null;
    }

    // Check status change for timeline logging
    if (data.status && data.status !== existing.status) {
      await db.candidateTimeline.create({
        data: {
          candidateId,
          eventType: "STATUS_CHANGE",
          title: `Status Changed: ${existing.status} → ${data.status}`,
          description: `Stage moved from ${existing.status} to ${data.status}`,
          performedBy: session.fullName,
        },
      });
    }

    // Check payment status change (Admin only)
    if (isAdmin && data.paymentStatus && data.paymentStatus !== existing.paymentStatus) {
      await db.candidateTimeline.create({
        data: {
          candidateId,
          eventType: "PAYMENT_CHANGE",
          title: `Payment Status: ${data.paymentStatus}`,
          description: `Payment status updated from ${existing.paymentStatus} to ${data.paymentStatus}`,
          performedBy: session.fullName,
        },
      });
    }

    const updated = await db.candidate.update({
      where: { id: candidateId },
      data: updateData,
      include: {
        company: true,
        recruiter: { include: { user: true } },
        timeline: { orderBy: { eventDate: "desc" } },
      },
    });

    // Broadcast update in real-time across all browser sessions
    notifyCrmUpdate("CANDIDATE_UPDATED", { id: candidateId, status: updated.status });

    return NextResponse.json({ success: true, candidate: updated });
  } catch (error) {
    console.error("Candidate PUT error:", error);
    return NextResponse.json({ error: "Failed to update candidate" }, { status: 500 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getSession();
    if (!session || (session.role !== "admin" && session.role !== "manager")) {
      return NextResponse.json({ error: "Unauthorized: Only administrators can delete candidate records." }, { status: 403 });
    }

    const { id } = await params;
    const candidateId = parseInt(id);

    const existing = await db.candidate.findUnique({
      where: { id: candidateId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    await db.candidate.delete({
      where: { id: candidateId },
    });

    // Broadcast deletion in real-time across all browser sessions
    notifyCrmUpdate("CANDIDATE_DELETED", { id: candidateId });

    return NextResponse.json({ success: true, message: `Candidate ${existing.name} deleted.` });
  } catch (error) {
    console.error("Candidate DELETE error:", error);
    return NextResponse.json({ error: "Failed to delete candidate" }, { status: 500 });
  }
}

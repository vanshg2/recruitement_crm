import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (session.role !== "admin" && session.role !== "manager") {
      return NextResponse.json({ error: "Forbidden: Access restricted to administrators." }, { status: 403 });
    }

    const { candidateId, invoiceNumber, invoiceDate, paymentMode, transactionId } = await req.json();

    const candidate = await db.candidate.findUnique({
      where: { id: parseInt(candidateId) },
      include: { company: true },
    });

    if (!candidate) {
      return NextResponse.json({ error: "Candidate not found" }, { status: 404 });
    }

    const today = new Date();

    // Update candidate
    const updatedCandidate = await db.candidate.update({
      where: { id: candidate.id },
      data: {
        paymentStatus: "Received",
        status: "Payment Received",
        paymentReceivedDate: today,
        invoiceNumber: invoiceNumber || candidate.invoiceNumber,
        invoiceDate: invoiceDate ? new Date(invoiceDate) : candidate.invoiceDate,
      },
    });

    // Create / update Payment record
    const paymentRef = `PAY-${candidate.candidateId}-${Date.now().toString().slice(-4)}`;
    await db.payment.create({
      data: {
        paymentRef,
        candidateId: candidate.id,
        companyId: candidate.companyId,
        amount: candidate.paymentAmount,
        status: "Received",
        receivedDate: today,
        invoiceNumber: invoiceNumber || candidate.invoiceNumber,
        paymentMode: paymentMode || "Bank Transfer",
        transactionId: transactionId || null,
        notes: `Payment recorded by ${session.fullName}`,
      },
    });

    // Add candidate timeline
    await db.candidateTimeline.create({
      data: {
        candidateId: candidate.id,
        eventType: "PAYMENT_RECEIVED",
        title: `Payment Received: ₹${candidate.paymentAmount.toLocaleString("en-IN")}`,
        description: `Full placement fee collected from ${candidate.company?.name || "client company"}`,
        performedBy: session.fullName,
      },
    });

    // Log activity
    await db.activityLog.create({
      data: {
        userId: session.id,
        candidateId: candidate.id,
        action: "RECORD_PAYMENT",
        entityType: "payment",
        entityId: candidate.id,
        details: `Recorded ₹${candidate.paymentAmount} payment for candidate ${candidate.candidateId}`,
      },
    });

    return NextResponse.json({ success: true, candidate: updatedCandidate });
  } catch (error) {
    console.error("Payment Record API error:", error);
    return NextResponse.json({ error: "Failed to record payment" }, { status: 500 });
  }
}

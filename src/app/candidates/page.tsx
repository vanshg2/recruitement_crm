import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { CandidatesClient } from "@/components/candidates/CandidatesClient";

export default async function CandidatesPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "admin" || session.role === "manager";
  const userRecruiterId = session.recruiterId;

  // Show all candidates across the system so data is synchronized between Admin and Recruiter
  const rawCandidates = await db.candidate.findMany({
    include: {
      company: { select: { id: true, name: true } },
      recruiter: {
        select: {
          id: true,
          user: { select: { fullName: true } },
        },
      },
      timeline: {
        orderBy: { eventDate: "desc" },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const candidates = rawCandidates.map((c) => ({
    ...c,
    paymentAmount: isAdmin ? c.paymentAmount : 0, // Conceal financial fee rates from recruiters
    selectionDate: c.selectionDate ? c.selectionDate.toISOString() : null,
    joiningDate: c.joiningDate ? c.joiningDate.toISOString() : null,
    expectedJoiningDate: c.expectedJoiningDate ? c.expectedJoiningDate.toISOString() : null,
    paymentReceivedDate: c.paymentReceivedDate ? c.paymentReceivedDate.toISOString() : null,
    invoiceDate: c.invoiceDate ? c.invoiceDate.toISOString() : null,
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
    timeline: c.timeline.map((t) => ({
      ...t,
      eventDate: t.eventDate.toISOString(),
    })),
  }));

  // Fetch companies for filters
  const companies = await db.company.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  // Fetch all recruiters for filters
  const recruitersRaw = await db.recruiter.findMany({
    where: { isActive: true },
    include: { user: true },
  });

  const recruiters = recruitersRaw.map((r) => ({
    id: r.id,
    name: r.user.fullName,
  }));

  return (
    <AppShell>
      <CandidatesClient
        initialCandidates={candidates}
        companies={companies}
        recruiters={recruiters}
        isAdmin={isAdmin}
      />
    </AppShell>
  );
}

import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { PaymentsClient } from "@/components/payments/PaymentsClient";

export default async function PaymentsPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  // Access Control: Only admin and manager can access payments & invoices
  if (session.role !== "admin" && session.role !== "manager") {
    redirect("/");
  }

  // Pending eligible candidates (reached 90 days with pending or overdue payment)
  const rawPending = await db.candidate.findMany({
    where: {
      paymentStatus: { in: ["Pending", "Overdue"] },
      is90DayEligible: true,
    },
    include: {
      company: true,
      recruiter: { include: { user: true } },
    },
    orderBy: { joiningDate: "asc" },
  });

  const pendingCandidates = rawPending.map((c) => ({
    ...c,
    joiningDate: c.joiningDate ? c.joiningDate.toISOString() : null,
    paymentReceivedDate: c.paymentReceivedDate ? c.paymentReceivedDate.toISOString() : null,
    invoiceDate: c.invoiceDate ? c.invoiceDate.toISOString() : null,
  }));

  // Received candidates
  const rawReceived = await db.candidate.findMany({
    where: {
      paymentStatus: "Received",
    },
    include: {
      company: true,
      recruiter: { include: { user: true } },
    },
    orderBy: { paymentReceivedDate: "desc" },
  });

  const receivedCandidates = rawReceived.map((c) => ({
    ...c,
    joiningDate: c.joiningDate ? c.joiningDate.toISOString() : null,
    paymentReceivedDate: c.paymentReceivedDate ? c.paymentReceivedDate.toISOString() : null,
    invoiceDate: c.invoiceDate ? c.invoiceDate.toISOString() : null,
  }));

  // All joined / eligible candidates for invoice generator dropdown
  const rawAllEligible = await db.candidate.findMany({
    where: {
      joiningDate: { not: null },
    },
    include: {
      company: true,
      recruiter: { include: { user: true } },
    },
    orderBy: { name: "asc" },
  });

  const allEligibleCandidates = rawAllEligible.map((c) => ({
    ...c,
    joiningDate: c.joiningDate ? c.joiningDate.toISOString() : null,
    paymentReceivedDate: c.paymentReceivedDate ? c.paymentReceivedDate.toISOString() : null,
    invoiceDate: c.invoiceDate ? c.invoiceDate.toISOString() : null,
  }));

  return (
    <AppShell>
      <PaymentsClient
        pendingCandidates={pendingCandidates}
        receivedCandidates={receivedCandidates}
        allEligibleCandidates={allEligibleCandidates}
      />
    </AppShell>
  );
}

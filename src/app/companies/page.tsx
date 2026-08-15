import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { CompaniesClient } from "@/components/companies/CompaniesClient";

export default async function CompaniesPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "admin" || session.role === "manager";

  const rawCompanies = await db.company.findMany({
    where: { isActive: true },
    include: {
      candidates: true,
    },
    orderBy: { name: "asc" },
  });

  const companies = rawCompanies.map((c) => {
    const total = c.candidates.length;
    const joined = c.candidates.filter((cand) =>
      ["Joined", "Completed 30 Days", "Completed 60 Days", "Completed 90 Days", "Payment Pending", "Payment Received"].includes(cand.status)
    ).length;

    // Conceal commercial client revenue numbers from recruiters
    const pendingRevenue = isAdmin
      ? c.candidates
          .filter((cand) => cand.paymentStatus === "Pending" && cand.is90DayEligible)
          .reduce((sum, cand) => sum + cand.paymentAmount, 0)
      : 0;

    const receivedRevenue = isAdmin
      ? c.candidates
          .filter((cand) => cand.paymentStatus === "Received")
          .reduce((sum, cand) => sum + cand.paymentAmount, 0)
      : 0;

    return {
      id: c.id,
      name: c.name,
      industry: c.industry || "—",
      contactPerson: c.contactPerson || "—",
      contactEmail: c.contactEmail || "",
      contactPhone: c.contactPhone || "",
      address: c.address || "",
      website: c.website || "",
      total,
      joined,
      pendingRevenue,
      receivedRevenue,
    };
  });

  return (
    <AppShell>
      <CompaniesClient
        companies={companies}
        isAdmin={isAdmin}
      />
    </AppShell>
  );
}

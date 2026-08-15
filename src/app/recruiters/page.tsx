import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { RecruitersClient } from "@/components/recruiters/RecruitersClient";

export default async function RecruitersPage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "admin" || session.role === "manager";

  const rawRecruiters = await db.recruiter.findMany({
    where: { isActive: true },
    include: {
      user: true,
      candidates: true,
    },
  });

  const recruiters = rawRecruiters.map((r) => {
    const total = r.candidates.length;
    const joined = r.candidates.filter((c) =>
      ["Joined", "Completed 30 Days", "Completed 60 Days", "Completed 90 Days", "Payment Pending", "Payment Received"].includes(c.status)
    ).length;
    const drops = r.candidates.filter((c) => c.status === "Drop").length;
    const active = r.candidates.filter((c) =>
      ["Interview Scheduled", "Selected"].includes(c.status)
    ).length;
    // Hide commercial corporate revenue from recruiters
    const revenue = isAdmin
      ? r.candidates
          .filter((c) => c.paymentStatus === "Received")
          .reduce((sum, c) => sum + c.paymentAmount, 0)
      : 0;

    return {
      id: r.id,
      userId: r.user.id,
      name: r.user.fullName,
      username: r.user.username,
      email: r.user.email,
      phone: r.user.phone || "—",
      department: r.department || "General",
      specialization: r.specialization || "General",
      targetMonthly: r.targetMonthly,
      total,
      active,
      joined,
      drops,
      revenue,
      conversion: total > 0 ? Math.round((joined / total) * 100) : 0,
    };
  });

  if (isAdmin) {
    recruiters.sort((a, b) => b.revenue - a.revenue || b.joined - a.joined);
  } else {
    recruiters.sort((a, b) => b.joined - a.joined || b.conversion - a.conversion);
  }

  return (
    <AppShell>
      <RecruitersClient
        recruiters={recruiters}
        isAdmin={isAdmin}
      />
    </AppShell>
  );
}

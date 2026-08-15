import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { DashboardClient } from "@/components/dashboard/DashboardClient";
import { seedDatabaseIfEmpty } from "@/lib/seed";

export default async function DashboardPage() {
  await seedDatabaseIfEmpty();
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "admin" || session.role === "manager";
  const userRecruiterId = session.recruiterId;

  // 1. Fetch system-wide KPI metrics synchronized across all users
  const today = new Date();
  const monthStart = new Date(today.getFullYear(), today.getMonth(), 1);

  const [
    totalCandidates,
    activeCandidates,
    joinedCandidates,
    drops,
    monthJoins,
    completed90Days,
    alerts90Day,
  ] = await Promise.all([
    db.candidate.count(),
    db.candidate.count({
      where: { status: { in: ["Interview Scheduled", "Selected"] } },
    }),
    db.candidate.count({
      where: {
        status: {
          in: [
            "Joined",
            "Completed 30 Days",
            "Completed 60 Days",
            "Completed 90 Days",
            "Payment Pending",
            "Payment Received",
          ],
        },
      },
    }),
    db.candidate.count({ where: { status: "Drop" } }),
    db.candidate.count({ where: { joiningDate: { gte: monthStart } } }),
    db.candidate.count({
      where: { status: { in: ["Completed 90 Days", "Payment Pending"] } },
    }),
    db.candidate.count({
      where: { is90DayEligible: true, paymentStatus: "Pending" },
    }),
  ]);

  // Financial aggregates: ONLY visible to Admin/Manager; 0 for Recruiters
  let pendingPayment = 0;
  let receivedPayment = 0;
  let monthRevenue = 0;

  if (isAdmin) {
    const [pendingPaymentAgg, receivedPaymentAgg, monthRevenueAgg] = await Promise.all([
      db.candidate.aggregate({
        where: { paymentStatus: "Pending", is90DayEligible: true },
        _sum: { paymentAmount: true },
      }),
      db.candidate.aggregate({
        where: { paymentStatus: "Received" },
        _sum: { paymentAmount: true },
      }),
      db.candidate.aggregate({
        where: {
          paymentStatus: "Received",
          paymentReceivedDate: { gte: monthStart },
        },
        _sum: { paymentAmount: true },
      }),
    ]);

    pendingPayment = pendingPaymentAgg._sum.paymentAmount || 0;
    receivedPayment = receivedPaymentAgg._sum.paymentAmount || 0;
    monthRevenue = monthRevenueAgg._sum.paymentAmount || 0;
  }

  // Approaching 90-Day Candidates (joined between 75 and 89 days ago)
  const threshold75 = new Date(today);
  threshold75.setDate(threshold75.getDate() - 75);
  const threshold89 = new Date(today);
  threshold89.setDate(threshold89.getDate() - 89);

  const approachingCandidates = await db.candidate.findMany({
    where: {
      joiningDate: {
        lte: threshold75,
        gte: threshold89,
      },
      status: {
        in: ["Joined", "Completed 30 Days", "Completed 60 Days"],
      },
    },
    include: { company: true, recruiter: { include: { user: true } } },
    orderBy: { joiningDate: "asc" },
  });

  const formattedApproaching = approachingCandidates.map((c) => {
    const daysIn = c.joiningDate
      ? Math.floor((today.getTime() - new Date(c.joiningDate).getTime()) / (1000 * 60 * 60 * 24))
      : 0;
    return {
      id: c.id,
      candidateId: c.candidateId,
      name: c.name,
      phone: c.phone,
      company: c.company?.name || "—",
      joiningDate: c.joiningDate ? c.joiningDate.toISOString().split("T")[0] : "—",
      daysIn,
      daysLeft: Math.max(0, 90 - daysIn),
      amount: isAdmin ? c.paymentAmount : 0,
    };
  });

  // Status Distribution — synchronized system-wide
  const candidatesByStatus = await db.candidate.groupBy({
    by: ["status"],
    _count: { id: true },
  });

  const statusDistribution = candidatesByStatus.map((item) => ({
    status: item.status,
    count: item._count.id,
  }));

  // Recruiter Leaderboard
  const recruiters = await db.recruiter.findMany({
    where: { isActive: true },
    include: {
      user: true,
      candidates: true,
    },
  });

  const recruiterStats = recruiters.map((rec) => {
    const total = rec.candidates.length;
    const joined = rec.candidates.filter((c) =>
      ["Joined", "Completed 30 Days", "Completed 60 Days", "Completed 90 Days", "Payment Pending", "Payment Received"].includes(c.status)
    ).length;
    const dropped = rec.candidates.filter((c) => c.status === "Drop").length;
    // Hide commercial corporate revenue from recruiters
    const revenue = isAdmin
      ? rec.candidates
          .filter((c) => c.paymentStatus === "Received")
          .reduce((sum, c) => sum + c.paymentAmount, 0)
      : 0;

    return {
      id: rec.id,
      name: rec.user.fullName,
      department: rec.department || "General",
      total,
      joined,
      dropped,
      revenue,
      conversionRate: total > 0 ? Math.round((joined / total) * 100) : 0,
    };
  });

  // Sort by revenue if admin, or by joined placements if recruiter
  if (isAdmin) {
    recruiterStats.sort((a, b) => b.revenue - a.revenue || b.joined - a.joined);
  } else {
    recruiterStats.sort((a, b) => b.joined - a.joined || b.conversionRate - a.conversionRate);
  }

  // Client Company Pipeline
  const companies = await db.company.findMany({
    where: { isActive: true },
    include: {
      candidates: true,
    },
  });

  const companyStats = companies.map((comp) => {
    const total = comp.candidates.length;
    const joined = comp.candidates.filter((c) =>
      ["Joined", "Completed 30 Days", "Completed 60 Days", "Completed 90 Days", "Payment Pending", "Payment Received"].includes(c.status)
    ).length;
    const pendingAmount = isAdmin
      ? comp.candidates
          .filter((c) => c.paymentStatus === "Pending" && c.is90DayEligible)
          .reduce((sum, c) => sum + c.paymentAmount, 0)
      : 0;
    const receivedAmount = isAdmin
      ? comp.candidates
          .filter((c) => c.paymentStatus === "Received")
          .reduce((sum, c) => sum + c.paymentAmount, 0)
      : 0;

    return {
      id: comp.id,
      name: comp.name,
      total,
      joined,
      pendingAmount,
      receivedAmount,
    };
  });

  companyStats.sort((a, b) => b.total - a.total);

  // Monthly Activity Trend — real data from DB, scoped by role
  const now = new Date();
  const monthlyTrend: { month: string; joins: number; revenue: number }[] = [];

  for (let i = 7; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const start = new Date(d.getFullYear(), d.getMonth(), 1);
    const end = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59);
    const monthLabel = d.toLocaleString("en-IN", { month: "short" });

    const joinsCount = await db.candidate.count({
      where: {
        joiningDate: { gte: start, lte: end },
      },
    });

    let monthRev = 0;
    if (isAdmin) {
      const agg = await db.candidate.aggregate({
        where: {
          paymentStatus: "Received",
          paymentReceivedDate: { gte: start, lte: end },
        },
        _sum: { paymentAmount: true },
      });
      monthRev = agg._sum.paymentAmount || 0;
    }

    monthlyTrend.push({ month: monthLabel, joins: joinsCount, revenue: monthRev });
  }

  return (
    <AppShell>
      <DashboardClient
        user={session}
        isAdmin={isAdmin}
        kpis={{
          totalCandidates,
          activeCandidates,
          joinedCandidates,
          drops,
          monthJoins,
          completed90Days,
          alerts90Day,
          pendingPayment,
          receivedPayment,
          monthRevenue,
        }}
        approachingCandidates={formattedApproaching}
        statusDistribution={statusDistribution}
        recruiterStats={recruiterStats}
        companyStats={companyStats.slice(0, 5)}
        monthlyTrend={monthlyTrend}
      />
    </AppShell>
  );
}

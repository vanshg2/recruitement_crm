"use client";

import React from "react";
import Link from "next/link";
import {
  Users,
  Building2,
  TrendingUp,
  CircleDollarSign,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  MessageCircle,
  Trophy,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { getWhatsAppUrl, MESSAGE_TEMPLATES } from "@/lib/whatsapp";

interface DashboardClientProps {
  user: {
    id: number;
    fullName: string;
    username: string;
    role: string;
  };
  isAdmin: boolean;
  kpis: {
    totalCandidates: number;
    activeCandidates: number;
    joinedCandidates: number;
    drops: number;
    monthJoins: number;
    completed90Days: number;
    alerts90Day: number;
    pendingPayment: number;
    receivedPayment: number;
    monthRevenue: number;
  };
  approachingCandidates: {
    id: number;
    candidateId: string;
    name: string;
    phone: string;
    company: string;
    joiningDate: string;
    daysIn: number;
    daysLeft: number;
    amount: number;
  }[];
  statusDistribution: { status: string; count: number }[];
  recruiterStats: {
    id: number;
    name: string;
    department: string;
    total: number;
    joined: number;
    dropped: number;
    revenue: number;
    conversionRate: number;
  }[];
  companyStats: {
    id: number;
    name: string;
    total: number;
    joined: number;
    pendingAmount: number;
    receivedAmount: number;
  }[];
  monthlyTrend: { month: string; joins: number; revenue: number }[];
}

const STATUS_COLORS: Record<string, string> = {
  "Interview Scheduled": "#818cf8",
  Selected: "#38bdf8",
  Joined: "#34d399",
  "Completed 30 Days": "#60a5fa",
  "Completed 60 Days": "#a78bfa",
  "Completed 90 Days": "#f59e0b",
  "Payment Pending": "#fb923c",
  "Payment Received": "#10b981",
  Drop: "#f87171",
};

export function DashboardClient({
  user,
  isAdmin,
  kpis,
  approachingCandidates,
  statusDistribution,
  recruiterStats,
  companyStats,
  monthlyTrend,
}: DashboardClientProps) {
  const firstName = user.fullName.split(" ")[0];

  const pieData = statusDistribution.map((item) => ({
    name: item.status,
    value: item.count,
    color: STATUS_COLORS[item.status] || "#94a3b8",
  }));

  return (
    <div className="space-y-8 pb-12">
      {/* Top Welcome Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Welcome back, {firstName} 👋
            </h1>
            <Badge variant={isAdmin ? "purple" : "default"}>
              {isAdmin ? "Admin Console" : "Recruiter Workspace"}
            </Badge>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            {isAdmin
              ? "Company-wide recruitment performance, financial collections, and 90-day retention overview."
              : "Your active candidate pipeline, interview schedules, and milestone tracking."}
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link href="/candidates/add">
            <Button size="md" className="shadow-lg shadow-blue-500/20">
              <Users className="h-4 w-4" />
              <span>Add Candidate</span>
            </Button>
          </Link>
          {isAdmin && (
            <Link href="/payments">
              <Button variant="secondary" size="md">
                <CircleDollarSign className="h-4 w-4 text-emerald-400" />
                <span>Financial Accounts</span>
              </Button>
            </Link>
          )}
        </div>
      </div>

      {/* 90-Day Urgent Collection Banner (Admin Only) */}
      {kpis.alerts90Day > 0 && isAdmin && (
        <div className="relative overflow-hidden rounded-2xl border border-amber-500/40 bg-gradient-to-r from-amber-950/70 via-slate-900/90 to-amber-950/40 p-5 shadow-xl shadow-amber-950/30">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/20 border border-amber-500/30 text-amber-400 shadow-inner">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-bold text-amber-300 text-sm md:text-base">
                    {kpis.alerts90Day} Candidate(s) Completed 90 Days!
                  </span>
                  <Badge variant="warning">Ready to Invoice</Badge>
                </div>
                <p className="text-xs text-amber-200/80 mt-0.5">
                  ₹{kpis.pendingPayment.toLocaleString("en-IN")} in placement fees is eligible for immediate collection.
                </p>
              </div>
            </div>

            <Link href="/payments">
              <Button size="sm" className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold">
                <span>View Pending Payments</span>
                <ArrowUpRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      )}

      {/* Section 1: Candidate Overview KPIs */}
      <div>
        <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
          <Users className="h-3.5 w-3.5 text-blue-400" />
          <span>{isAdmin ? "Company Candidate Pipeline" : "My Candidate Sourcing & Pipeline"}</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-blue-500" />
            <div className="text-xs text-slate-400 font-medium">{isAdmin ? "Total Candidates" : "My Sourced Candidates"}</div>
            <div className="text-2xl font-black text-white mt-1">{kpis.totalCandidates}</div>
            <div className="text-[11px] text-blue-400 mt-1 flex items-center gap-1">
              <Users className="h-3 w-3" /> In database
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-indigo-500" />
            <div className="text-xs text-slate-400 font-medium">In Process</div>
            <div className="text-2xl font-black text-white mt-1">{kpis.activeCandidates}</div>
            <div className="text-[11px] text-indigo-400 mt-1 flex items-center gap-1">
              <Clock className="h-3 w-3" /> Interview / Selected
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-emerald-500" />
            <div className="text-xs text-slate-400 font-medium">Currently Working</div>
            <div className="text-2xl font-black text-white mt-1">{kpis.joinedCandidates}</div>
            <div className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1">
              <CheckCircle2 className="h-3 w-3" /> Joined & Retained
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm relative overflow-hidden">
            <div className="absolute top-0 left-0 right-0 h-1 bg-rose-500" />
            <div className="text-xs text-slate-400 font-medium">Drops / Dropout</div>
            <div className="text-2xl font-black text-white mt-1">{kpis.drops}</div>
            <div className="text-[11px] text-rose-400 mt-1">Left before 90d</div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-900/80 p-4 shadow-sm relative overflow-hidden col-span-2 sm:col-span-1">
            <div className="absolute top-0 left-0 right-0 h-1 bg-sky-500" />
            <div className="text-xs text-slate-400 font-medium">Joined This Month</div>
            <div className="text-2xl font-black text-white mt-1">{kpis.monthJoins}</div>
            <div className="text-[11px] text-sky-400 mt-1 flex items-center gap-1">
              <Calendar className="h-3 w-3" /> Current Cycle
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Financial KPIs (Strictly Admin / Manager Only) */}
      {isAdmin && (
        <div>
          <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <CircleDollarSign className="h-3.5 w-3.5 text-emerald-400" />
            <span>Corporate Financial & Collection Accounts</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-amber-800/40 bg-amber-950/20 p-4 shadow-sm relative overflow-hidden">
              <div className="text-xs text-amber-300 font-medium">Amount to Collect (90-Day Dues)</div>
              <div className="text-2xl font-black text-amber-400 mt-1">
                ₹{kpis.pendingPayment.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-amber-300/70 mt-1">
                From {kpis.alerts90Day} eligible candidates
              </div>
            </div>

            <div className="rounded-xl border border-emerald-800/40 bg-emerald-950/20 p-4 shadow-sm relative overflow-hidden">
              <div className="text-xs text-emerald-300 font-medium">Total Revenue Collected</div>
              <div className="text-2xl font-black text-emerald-400 mt-1">
                ₹{kpis.receivedPayment.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-emerald-300/70 mt-1">Settled in bank account</div>
            </div>

            <div className="rounded-xl border border-blue-800/40 bg-blue-950/20 p-4 shadow-sm relative overflow-hidden">
              <div className="text-xs text-blue-300 font-medium">This Month Realized</div>
              <div className="text-2xl font-black text-blue-400 mt-1">
                ₹{kpis.monthRevenue.toLocaleString("en-IN")}
              </div>
              <div className="text-[11px] text-blue-300/70 mt-1">Invoiced and realized</div>
            </div>

            <div className="rounded-xl border border-purple-800/40 bg-purple-950/20 p-4 shadow-sm relative overflow-hidden">
              <div className="text-xs text-purple-300 font-medium">90-Day Retention Rate</div>
              <div className="text-2xl font-black text-purple-400 mt-1">{kpis.completed90Days}</div>
              <div className="text-[11px] text-purple-300/70 mt-1">Placements passed 90 days</div>
            </div>
          </div>
        </div>
      )}

      {/* Section 3: Interactive Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Monthly Trend Chart */}
        <Card className="lg:col-span-2 border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-blue-400" />
                  Monthly Performance Trend
                </CardTitle>
                <CardDescription className="text-xs">
                  {isAdmin
                    ? "Monthly candidate joins and realized recruitment revenue"
                    : "Monthly candidate joining and placement velocity"}
                </CardDescription>
              </div>
              <Badge variant="outline">2026</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4">
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <XAxis dataKey="month" stroke="#64748b" fontSize={12} tickLine={false} />
                  <YAxis stroke="#64748b" fontSize={12} tickLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                      color: "#f8fafc",
                    }}
                    formatter={(val: any, name: any) => [
                      name === "revenue" ? `₹${Number(val || 0).toLocaleString("en-IN")}` : val,
                      name === "revenue" ? "Revenue" : "Joins",
                    ]}
                  />
                  <Bar dataKey="joins" fill="#3b82f6" radius={[4, 4, 0, 0]} name="Joins" />
                  {isAdmin && (
                    <Bar dataKey="revenue" fill="#10b981" radius={[4, 4, 0, 0]} name="Revenue (₹)" />
                  )}
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Right: Pipeline Status Donut */}
        <Card className="border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="h-4 w-4 text-purple-400" />
              Pipeline Stage Breakdown
            </CardTitle>
            <CardDescription className="text-xs">
              {isAdmin ? "Company-wide distribution by stage" : "Your candidate distribution by stage"}
            </CardDescription>
          </CardHeader>
          <CardContent className="pt-2">
            <div className="h-[280px] w-full flex items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#0f172a" strokeWidth={2} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "#0f172a",
                      borderColor: "#334155",
                      borderRadius: "0.75rem",
                      fontSize: "12px",
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    iconSize={8}
                    wrapperStyle={{ fontSize: "11px", paddingTop: "8px" }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Section 4: Approaching 90 Days & Recruiter Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Approaching 90 Days List */}
        <Card className="border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-3 border-b border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Clock className="h-4 w-4 text-amber-400" />
                  Approaching 90-Day Retention
                </CardTitle>
                <CardDescription className="text-xs">
                  {isAdmin
                    ? "Candidates 75-89 days in (upcoming billing opportunities)"
                    : "Your placed candidates approaching 90-day retention"}
                </CardDescription>
              </div>
              <Badge variant="warning">{approachingCandidates.length} Candidates</Badge>
            </div>
          </CardHeader>
          <CardContent className="pt-4 divide-y divide-slate-800/60">
            {approachingCandidates.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">
                No candidates currently approaching 90 days.
              </div>
            ) : (
              approachingCandidates.map((c) => {
                const waUrl = getWhatsAppUrl(
                  c.phone,
                  MESSAGE_TEMPLATES.follow_up({ name: c.name })
                );

                return (
                  <div key={c.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm text-slate-200">{c.name}</span>
                        <span className="text-[10px] font-mono text-slate-400">({c.candidateId})</span>
                      </div>
                      <div className="text-xs text-slate-400">
                        🏢 {c.company} &bull; Joined: {c.joiningDate}
                      </div>
                      <div className="text-xs font-semibold text-amber-400">
                        ⏳ {c.daysIn} days completed ({c.daysLeft} days left)
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {isAdmin && c.amount > 0 && (
                        <div className="text-right">
                          <div className="text-xs font-bold text-emerald-400">
                            ₹{c.amount.toLocaleString("en-IN")}
                          </div>
                          <div className="text-[10px] text-slate-500">Placement Fee</div>
                        </div>
                      )}

                      <a
                        href={waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-emerald-600/20 p-2 text-emerald-400 hover:bg-emerald-600 hover:text-white transition-colors"
                        title="Quick WhatsApp follow up"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </a>
                    </div>
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>

        {/* Recruiter Leaderboard */}
        <Card className="border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-3 border-b border-slate-800/80">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-yellow-400" />
                  Recruiter Performance Leaderboard
                </CardTitle>
                <CardDescription className="text-xs">
                  {isAdmin
                    ? "Placements, conversion rates, and revenue generated"
                    : "Team placement rankings & conversion rates"}
                </CardDescription>
              </div>
              <Link href="/recruiters">
                <Button variant="ghost" size="sm" className="text-xs text-blue-400">
                  View All
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent className="pt-4 divide-y divide-slate-800/60">
            {recruiterStats.map((r, index) => (
              <div key={r.id} className="py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-7 w-7 items-center justify-center rounded-lg font-bold text-xs ${
                      index === 0
                        ? "bg-yellow-500/20 text-yellow-300 border border-yellow-500/40"
                        : index === 1
                        ? "bg-slate-400/20 text-slate-200 border border-slate-400/40"
                        : index === 2
                        ? "bg-amber-700/20 text-amber-400 border border-amber-700/40"
                        : "bg-slate-800 text-slate-400"
                    }`}
                  >
                    #{index + 1}
                  </div>
                  <div>
                    <div className="font-semibold text-sm text-slate-200">{r.name}</div>
                    <div className="text-xs text-slate-400">{r.department}</div>
                  </div>
                </div>

                <div className="flex items-center gap-4 text-right">
                  <div>
                    <div className="text-xs font-semibold text-slate-200">{r.joined} Joined</div>
                    <div className="text-[10px] text-emerald-400">{r.conversionRate}% Conversion</div>
                  </div>
                  {isAdmin && (
                    <div className="w-24">
                      <div className="text-xs font-bold text-emerald-400">
                        ₹{r.revenue.toLocaleString("en-IN")}
                      </div>
                      <div className="text-[10px] text-slate-500">Collected</div>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Section 5: Top Client Companies */}
      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-4 w-4 text-blue-400" />
                Top Client Companies
              </CardTitle>
              <CardDescription className="text-xs">
                Key hiring partners & placement distribution
              </CardDescription>
            </div>
            <Link href="/companies">
              <Button variant="ghost" size="sm" className="text-xs text-blue-400">
                View Companies
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {companyStats.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-slate-800 bg-slate-950/70 p-3.5 space-y-2 hover:border-slate-700 transition-colors"
              >
                <div className="font-bold text-sm text-slate-200 truncate" title={c.name}>
                  {c.name}
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Placements:</span>
                  <span className="font-bold text-slate-200">{c.total}</span>
                </div>
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Working:</span>
                  <span className="font-bold text-emerald-400">{c.joined}</span>
                </div>
                {isAdmin && (
                  <div className="flex items-center justify-between text-xs text-slate-400 pt-1 border-t border-slate-800/80">
                    <span>Revenue:</span>
                    <span className="font-bold text-blue-400">₹{c.receivedAmount.toLocaleString("en-IN")}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

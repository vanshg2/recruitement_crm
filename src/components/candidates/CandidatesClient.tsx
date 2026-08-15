"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Users,
  LayoutGrid,
  List,
  Search,
  Download,
  Plus,
  Filter,
  RefreshCw,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { CandidateKanban } from "./CandidateKanban";
import { CandidateTable } from "./CandidateTable";
import { CandidateDrawer, CandidateDetail } from "./CandidateDrawer";
import { toast } from "sonner";

export function CandidatesClient({
  initialCandidates,
  companies,
  recruiters,
  isAdmin = false,
}: {
  initialCandidates: CandidateDetail[];
  companies: { id: number; name: string }[];
  recruiters: { id: number; name: string }[];
  isAdmin?: boolean;
}) {
  const [candidates, setCandidates] = useState<CandidateDetail[]>(initialCandidates);
  const [viewMode, setViewMode] = useState<"kanban" | "table">("kanban");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("all");
  const [selectedCandidate, setSelectedCandidate] = useState<CandidateDetail | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Real-time synchronization across browser tabs/roles
  React.useEffect(() => {
    const handleRealtimeUpdate = async () => {
      try {
        const res = await fetch("/api/candidates");
        if (res.ok) {
          const data = await res.json();
          if (data.candidates) {
            setCandidates(data.candidates);
          }
        }
      } catch {
        // Silently ignore network hiccup
      }
    };

    window.addEventListener("crm-realtime-update", handleRealtimeUpdate);
    return () => {
      window.removeEventListener("crm-realtime-update", handleRealtimeUpdate);
    };
  }, []);

  // Filter candidates
  const filteredCandidates = candidates.filter((c) => {
    const s = search.toLowerCase();
    const matchesSearch =
      !search ||
      c.name.toLowerCase().includes(s) ||
      c.phone.toLowerCase().includes(s) ||
      c.candidateId.toLowerCase().includes(s) ||
      (c.designation && c.designation.toLowerCase().includes(s)) ||
      (c.company && c.company.name.toLowerCase().includes(s));

    const matchesStatus =
      statusFilter === "all" ||
      c.status === statusFilter ||
      (statusFilter === "90_days_eligible" && c.is90DayEligible && c.paymentStatus === "Pending");

    const matchesCompany =
      companyFilter === "all" || (c.companyId && c.companyId.toString() === companyFilter);

    return matchesSearch && matchesStatus && matchesCompany;
  });

  const handleSelectCandidate = (candidate: CandidateDetail) => {
    setSelectedCandidate(candidate);
    setDrawerOpen(true);
  };

  const handleStatusChange = async (candidateId: number, newStatus: string) => {
    try {
      const res = await fetch(`/api/candidates/${candidateId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.candidate) {
        setCandidates((prev) =>
          prev.map((c) => (c.id === candidateId ? { ...c, ...data.candidate } : c))
        );
        toast.success(`Moved candidate to ${newStatus}`);
      } else {
        toast.error("Failed to update status");
      }
    } catch {
      toast.error("Network error");
    }
  };

  const handleExportExcel = () => {
    const rows = filteredCandidates.map((c) => {
      const base: Record<string, any> = {
        "Candidate ID": c.candidateId,
        Name: c.name,
        Phone: c.phone,
        Email: c.email || "",
        Company: c.company?.name || "",
        Designation: c.designation || "",
        Recruiter: c.recruiter?.user?.fullName || "",
        Status: c.status,
        "Joining Date": c.joiningDate ? c.joiningDate.split("T")[0] : "",
        "Days Completed": c.daysCompleted,
      };
      // Only include financial data for admins
      if (isAdmin) {
        base["Payment Status"] = c.paymentStatus;
        base["Placement Fee (INR)"] = c.paymentAmount;
        base["90-Day Eligible"] = c.is90DayEligible ? "Yes" : "No";
      }
      return base;
    });

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Candidates");
    XLSX.writeFile(workbook, `RecruitPro_Candidates_${new Date().toISOString().split("T")[0]}.xlsx`);
    toast.success("Exported Excel file successfully!");
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {isAdmin ? "Candidate Pipeline" : "My Candidate Pipeline"}
            </h1>
            <Badge variant="default">{filteredCandidates.length} Total</Badge>
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            {isAdmin
              ? "Track hiring stages, candidate retention, and 90-day billing milestones."
              : "Track your sourced candidates through interview, joining, and 90-day retention stages."}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button variant="outline" size="sm" onClick={handleExportExcel}>
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </Button>

          <Link href="/candidates/add">
            <Button size="sm">
              <Plus className="h-4 w-4" />
              <span>Add Candidate</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Filter and View Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="flex flex-1 flex-wrap items-center gap-3">
          {/* Search Input */}
          <div className="relative min-w-[220px] flex-1">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name, phone, company, role..."
              className="h-9 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
            />
          </div>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Stages</option>
            {isAdmin && <option value="90_days_eligible">🎯 90-Day Ready to Invoice</option>}
            <option value="Interview Scheduled">Interview Scheduled</option>
            <option value="Selected">Selected</option>
            <option value="Joined">Joined</option>
            <option value="Completed 30 Days">Completed 30 Days</option>
            <option value="Completed 60 Days">Completed 60 Days</option>
            <option value="Completed 90 Days">Completed 90 Days</option>
            {isAdmin && <option value="Payment Received">Payment Received</option>}
            <option value="Drop">Drop / Dropout</option>
          </select>

          {/* Company Filter */}
          <select
            value={companyFilter}
            onChange={(e) => setCompanyFilter(e.target.value)}
            className="h-9 rounded-xl border border-slate-700 bg-slate-950 px-3 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
          >
            <option value="all">All Companies</option>
            {companies.map((comp) => (
              <option key={comp.id} value={comp.id.toString()}>
                {comp.name}
              </option>
            ))}
          </select>
        </div>

        {/* View Switcher: Kanban vs Table */}
        <div className="flex items-center rounded-xl border border-slate-800 bg-slate-950 p-1 shrink-0 self-end lg:self-auto">
          <button
            onClick={() => setViewMode("kanban")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "kanban"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            <span>Kanban</span>
          </button>

          <button
            onClick={() => setViewMode("table")}
            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
              viewMode === "table"
                ? "bg-blue-600 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Table</span>
          </button>
        </div>
      </div>

      {/* Main View: Kanban or Table */}
      {viewMode === "kanban" ? (
        <CandidateKanban
          candidates={filteredCandidates}
          onSelectCandidate={handleSelectCandidate}
          onStatusChange={handleStatusChange}
        />
      ) : (
        <CandidateTable
          candidates={filteredCandidates}
          onSelectCandidate={handleSelectCandidate}
        />
      )}

      {/* Slide-over Profile Drawer */}
      <CandidateDrawer
        candidate={selectedCandidate}
        open={drawerOpen}
        onOpenChange={setDrawerOpen}
        companies={companies}
        recruiters={recruiters}
        isAdmin={isAdmin}
        onCandidateUpdated={(updated) => {
          setCandidates((prev) =>
            prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c))
          );
        }}
        onCandidateDeleted={(id) => {
          setCandidates((prev) => prev.filter((c) => c.id !== id));
        }}
      />
    </div>
  );
}

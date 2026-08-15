"use client";

import React, { useState } from "react";
import {
  MessageCircle,
  Building2,
  Calendar,
  Clock,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
} from "lucide-react";
import { Badge } from "../ui/Badge";
import { CandidateDetail } from "./CandidateDrawer";
import { getWhatsAppUrl } from "@/lib/whatsapp";

export function CandidateTable({
  candidates,
  onSelectCandidate,
}: {
  candidates: CandidateDetail[];
  onSelectCandidate: (candidate: CandidateDetail) => void;
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [sortField, setSortField] = useState<string>("joiningDate");
  const [sortAsc, setSortAsc] = useState(false);
  const pageSize = 15;

  // Sorting
  const sortedCandidates = [...candidates].sort((a: any, b: any) => {
    let valA = a[sortField];
    let valB = b[sortField];

    if (sortField === "company") {
      valA = a.company?.name || "";
      valB = b.company?.name || "";
    } else if (sortField === "recruiter") {
      valA = a.recruiter?.user?.fullName || "";
      valB = b.recruiter?.user?.fullName || "";
    }

    if (!valA) return 1;
    if (!valB) return -1;
    if (valA < valB) return sortAsc ? -1 : 1;
    if (valA > valB) return sortAsc ? 1 : -1;
    return 0;
  });

  const totalPages = Math.max(1, Math.ceil(sortedCandidates.length / pageSize));
  const paginated = sortedCandidates.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  const toggleSort = (field: string) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const getStatusBadgeVariant = (status: string) => {
    if (status === "Completed 90 Days" || status === "Payment Pending") return "warning";
    if (status === "Payment Received") return "success";
    if (status === "Joined" || status.includes("Completed")) return "default";
    if (status === "Drop") return "danger";
    return "secondary";
  };

  return (
    <div className="space-y-4">
      {/* Table Container */}
      <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/80 shadow-md backdrop-blur-md">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 bg-slate-950/80 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th
                  className="px-4 py-3.5 cursor-pointer hover:text-slate-200"
                  onClick={() => toggleSort("name")}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Candidate Name</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="px-4 py-3.5">Contact</th>
                <th
                  className="px-4 py-3.5 cursor-pointer hover:text-slate-200"
                  onClick={() => toggleSort("company")}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Client Company</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="px-4 py-3.5">Role</th>
                <th
                  className="px-4 py-3.5 cursor-pointer hover:text-slate-200"
                  onClick={() => toggleSort("status")}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Status / Days</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  className="px-4 py-3.5 cursor-pointer hover:text-slate-200"
                  onClick={() => toggleSort("joiningDate")}
                >
                  <div className="flex items-center gap-1.5">
                    <span>Joining Date</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th
                  className="px-4 py-3.5 text-right cursor-pointer hover:text-slate-200"
                  onClick={() => toggleSort("paymentAmount")}
                >
                  <div className="flex items-center justify-end gap-1.5">
                    <span>Fee (₹)</span>
                    <ArrowUpDown className="h-3 w-3" />
                  </div>
                </th>
                <th className="px-4 py-3.5 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {paginated.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-sm text-slate-500">
                    No matching candidates found.
                  </td>
                </tr>
              ) : (
                paginated.map((c) => {
                  const daysIn = c.joiningDate
                    ? Math.floor(
                        (new Date().getTime() - new Date(c.joiningDate).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : 0;

                  return (
                    <tr
                      key={c.id}
                      onClick={() => onSelectCandidate(c)}
                      className="hover:bg-slate-800/50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3.5 font-semibold text-slate-100">
                        <div className="flex items-center gap-2">
                          {c.is90DayEligible && c.paymentStatus === "Pending" && (
                            <span
                              className="h-2 w-2 rounded-full bg-amber-400 animate-pulse shrink-0"
                              title="90-day milestone reached! Ready for invoicing"
                            />
                          )}
                          <span>{c.name}</span>
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">{c.candidateId}</div>
                      </td>

                      <td className="px-4 py-3.5">
                        <div>{c.phone}</div>
                        {c.email && <div className="text-[11px] text-slate-400">{c.email}</div>}
                      </td>

                      <td className="px-4 py-3.5">
                        <span className="font-medium text-slate-200">
                          {c.company?.name || "—"}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-slate-300">
                        {c.designation || "—"}
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-col gap-1">
                          <Badge variant={getStatusBadgeVariant(c.status)}>
                            {c.status}
                          </Badge>
                          {c.joiningDate && (
                            <span className="text-[10px] text-slate-400">
                              {daysIn} days completed
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-slate-300">
                        {c.joiningDate ? (
                          <div className="flex items-center gap-1.5">
                            <Calendar className="h-3 w-3 text-slate-500" />
                            <span>{new Date(c.joiningDate).toISOString().split("T")[0]}</span>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5 text-right font-extrabold text-emerald-400">
                        {c.paymentAmount > 0
                          ? `₹${c.paymentAmount.toLocaleString("en-IN")}`
                          : "—"}
                      </td>

                      <td className="px-4 py-3.5 text-center" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5">
                          <a
                            href={getWhatsAppUrl(c.phone)}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-lg p-1.5 text-emerald-400 hover:bg-emerald-950 hover:text-emerald-300 transition-colors"
                            title="Chat on WhatsApp"
                          >
                            <MessageCircle className="h-4 w-4" />
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
          <div>
            Showing {(currentPage - 1) * pageSize + 1} to{" "}
            {Math.min(currentPage * pageSize, sortedCandidates.length)} of{" "}
            {sortedCandidates.length} candidates
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="rounded-lg border border-slate-700 p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span>
              Page {currentPage} of {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="rounded-lg border border-slate-700 p-1 text-slate-400 hover:bg-slate-800 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

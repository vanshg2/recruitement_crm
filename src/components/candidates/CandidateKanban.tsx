"use client";

import React, { useState } from "react";
import {
  Building2,
  Calendar,
  IndianRupee,
  Clock,
  ChevronRight,
  ChevronLeft,
  MessageCircle,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { Badge } from "../ui/Badge";
import { CandidateDetail } from "./CandidateDrawer";
import { getWhatsAppUrl, MESSAGE_TEMPLATES } from "@/lib/whatsapp";
import { toast } from "sonner";

export const PIPELINE_STAGES = [
  { id: "Interview Scheduled", label: "Interview Scheduled", color: "border-indigo-500/40 bg-indigo-950/20 text-indigo-300" },
  { id: "Selected", label: "Selected / Offered", color: "border-sky-500/40 bg-sky-950/20 text-sky-300" },
  { id: "Joined", label: "Joined (<30d)", color: "border-emerald-500/40 bg-emerald-950/20 text-emerald-300" },
  { id: "Completed 30 Days", label: "Completed 30 Days", color: "border-blue-500/40 bg-blue-950/20 text-blue-300" },
  { id: "Completed 60 Days", label: "Completed 60 Days", color: "border-purple-500/40 bg-purple-950/20 text-purple-300" },
  { id: "Completed 90 Days", label: "Completed 90 Days (Due)", color: "border-amber-500/60 bg-amber-950/30 text-amber-300 ring-1 ring-amber-500/30" },
  { id: "Payment Received", label: "Payment Received", color: "border-teal-500/40 bg-teal-950/20 text-teal-300" },
  { id: "Drop", label: "Dropped / Dropout", color: "border-rose-500/40 bg-rose-950/20 text-rose-300" },
];

export function CandidateKanban({
  candidates,
  onSelectCandidate,
  onStatusChange,
}: {
  candidates: CandidateDetail[];
  onSelectCandidate: (candidate: CandidateDetail) => void;
  onStatusChange: (candidateId: number, newStatus: string) => Promise<void>;
}) {
  const [draggingId, setDraggingId] = useState<number | null>(null);

  const getStageCandidates = (stageId: string) => {
    return candidates.filter((c) => {
      if (stageId === "Selected") {
        return c.status === "Selected";
      }
      if (stageId === "Completed 90 Days") {
        return c.status === "Completed 90 Days" || c.status === "Payment Pending";
      }
      return c.status === stageId;
    });
  };

  const handleDragStart = (e: React.DragEvent, id: number) => {
    e.dataTransfer.setData("text/plain", id.toString());
    setDraggingId(id);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: string) => {
    e.preventDefault();
    const candidateId = parseInt(e.dataTransfer.getData("text/plain"));
    setDraggingId(null);

    if (!candidateId) return;

    const candidate = candidates.find((c) => c.id === candidateId);
    if (candidate && candidate.status !== targetStage) {
      toast.info(`Moving ${candidate.name} to ${targetStage}...`);
      await onStatusChange(candidateId, targetStage);
    }
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-6 pt-2 scrollbar-thin">
      {PIPELINE_STAGES.map((stage) => {
        const stageCandidates = getStageCandidates(stage.id);
        const is90DayCol = stage.id === "Completed 90 Days";

        return (
          <div
            key={stage.id}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, stage.id)}
            className={`w-72 shrink-0 flex flex-col rounded-2xl border ${stage.color} p-3 min-h-[500px] transition-all`}
          >
            {/* Stage Column Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800/80 mb-3">
              <div className="flex items-center gap-2">
                <span className="font-bold text-xs uppercase tracking-wider">
                  {stage.label}
                </span>
              </div>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-slate-300 border border-slate-700">
                {stageCandidates.length}
              </span>
            </div>

            {/* Candidate Cards List */}
            <div className="flex-1 space-y-3 overflow-y-auto max-h-[calc(100vh-280px)] pr-1">
              {stageCandidates.length === 0 ? (
                <div className="h-32 flex items-center justify-center rounded-xl border border-dashed border-slate-800 text-xs text-slate-500 font-medium">
                  Drop candidate here
                </div>
              ) : (
                stageCandidates.map((candidate) => {
                  const daysIn = candidate.joiningDate
                    ? Math.floor(
                        (new Date().getTime() - new Date(candidate.joiningDate).getTime()) /
                          (1000 * 60 * 60 * 24)
                      )
                    : 0;

                  return (
                    <div
                      key={candidate.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, candidate.id)}
                      onClick={() => onSelectCandidate(candidate)}
                      className={`group relative rounded-xl border border-slate-800/90 bg-slate-900/90 p-3.5 shadow-md hover:border-blue-500/60 hover:bg-slate-850 hover:shadow-lg transition-all cursor-pointer select-none ${
                        is90DayCol ? "border-amber-500/40 bg-amber-950/10" : ""
                      }`}
                    >
                      {/* Top row: Name & Candidate ID */}
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-slate-100 group-hover:text-blue-300 transition-colors line-clamp-1">
                            {candidate.name}
                          </div>
                          <div className="text-[10px] font-mono text-slate-400">
                            {candidate.candidateId}
                          </div>
                        </div>

                        {candidate.paymentAmount > 0 && (
                          <div className="text-right">
                            <span className="text-xs font-extrabold text-emerald-400">
                              ₹{candidate.paymentAmount.toLocaleString("en-IN")}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Middle: Company & Designation */}
                      <div className="mt-2 space-y-1 text-xs text-slate-400">
                        {candidate.company && (
                          <div className="flex items-center gap-1.5 truncate">
                            <Building2 className="h-3 w-3 text-slate-500 shrink-0" />
                            <span className="truncate">{candidate.company.name}</span>
                          </div>
                        )}
                        {candidate.designation && (
                          <div className="text-[11px] text-slate-400 truncate">
                            {candidate.designation}
                          </div>
                        )}
                      </div>

                      {/* Bottom Milestones & Quick Actions */}
                      <div className="mt-3 flex items-center justify-between pt-2 border-t border-slate-800/80 text-[11px]">
                        {candidate.joiningDate ? (
                          <div className="flex items-center gap-1 text-slate-400 font-medium">
                            <Clock className="h-3 w-3 text-blue-400" />
                            <span>{daysIn} days</span>
                          </div>
                        ) : (
                          <div className="text-[10px] text-slate-500">Not joined</div>
                        )}

                        <div className="flex items-center gap-1">
                          <a
                            href={getWhatsAppUrl(candidate.phone)}
                            target="_blank"
                            rel="noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="rounded p-1 text-emerald-400 hover:bg-emerald-950 hover:text-emerald-300"
                            title="WhatsApp"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

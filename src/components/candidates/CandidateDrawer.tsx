"use client";

import React, { useState } from "react";
import {
  Phone,
  Mail,
  Building2,
  User,
  Calendar,
  IndianRupee,
  MessageCircle,
  Clock,
  Trash2,
  Save,
  CheckCircle2,
  FileText,
  AlertCircle,
} from "lucide-react";
import { Drawer } from "../ui/Drawer";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { Input, Textarea } from "../ui/Input";
import { Select } from "../ui/Select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/Tabs";
import { getWhatsAppUrl, getTemplateOptions, MESSAGE_TEMPLATES } from "@/lib/whatsapp";
import { toast } from "sonner";

export interface CandidateDetail {
  id: number;
  candidateId: string;
  name: string;
  phone: string;
  alternatePhone?: string | null;
  email?: string | null;
  designation?: string | null;
  ctc: number;
  companyId?: number | null;
  recruiterId?: number | null;
  company?: { id: number; name: string } | null;
  recruiter?: { id: number; user: { fullName: string } } | null;
  selectionDate?: string | null;
  joiningDate?: string | null;
  expectedJoiningDate?: string | null;
  status: string;
  paymentStatus: string;
  paymentAmount: number;
  paymentReceivedDate?: string | null;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  daysCompleted: number;
  is90DayEligible: boolean;
  notes?: string | null;
  dropReason?: string | null;
  timeline?: {
    id: number;
    eventType: string;
    eventDate: string;
    title: string;
    description?: string | null;
    performedBy?: string | null;
  }[];
}

export function CandidateDrawer({
  candidate,
  open,
  onOpenChange,
  companies = [],
  recruiters = [],
  onCandidateUpdated,
  onCandidateDeleted,
  isAdmin = false,
}: {
  candidate: CandidateDetail | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  companies: { id: number; name: string }[];
  recruiters: { id: number; name: string }[];
  onCandidateUpdated?: (updated: CandidateDetail) => void;
  onCandidateDeleted?: (id: number) => void;
  isAdmin?: boolean;
}) {
  const [activeTab, setActiveTab] = useState("overview");
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Form states
  const [formData, setFormData] = useState<Partial<CandidateDetail>>({});
  const [selectedTemplate, setSelectedTemplate] = useState("joining_reminder");

  React.useEffect(() => {
    if (candidate) {
      setFormData({
        ...candidate,
        selectionDate: candidate.selectionDate ? candidate.selectionDate.split("T")[0] : "",
        joiningDate: candidate.joiningDate ? candidate.joiningDate.split("T")[0] : "",
        expectedJoiningDate: candidate.expectedJoiningDate ? candidate.expectedJoiningDate.split("T")[0] : "",
        paymentReceivedDate: candidate.paymentReceivedDate ? candidate.paymentReceivedDate.split("T")[0] : "",
        invoiceDate: candidate.invoiceDate ? candidate.invoiceDate.split("T")[0] : "",
      });
    }
  }, [candidate]);

  if (!candidate) return null;

  const handleSave = async () => {
    setIsSaving(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to save candidate");
      } else {
        toast.success("Candidate updated successfully!");
        onCandidateUpdated?.(data.candidate);
        onOpenChange(false);
      }
    } catch {
      toast.error("Network error while saving");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Are you sure you want to permanently delete candidate ${candidate.name}?`)) {
      return;
    }
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/candidates/${candidate.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Candidate deleted");
        onCandidateDeleted?.(candidate.id);
        onOpenChange(false);
      } else {
        toast.error("Failed to delete candidate");
      }
    } finally {
      setIsDeleting(false);
    }
  };

  // WhatsApp Message Generator
  const waTemplates = getTemplateOptions();
  let generatedMsg = "";
  if (selectedTemplate === "joining_reminder") {
    generatedMsg = MESSAGE_TEMPLATES.joining_reminder({
      name: candidate.name,
      company: candidate.company?.name,
      joiningDate: formData.joiningDate || candidate.joiningDate?.split("T")[0],
    });
  } else if (selectedTemplate === "document_reminder") {
    generatedMsg = MESSAGE_TEMPLATES.document_reminder({ name: candidate.name });
  } else if (selectedTemplate === "selection_congratulations") {
    generatedMsg = MESSAGE_TEMPLATES.selection_congratulations({
      name: candidate.name,
      designation: candidate.designation || undefined,
      company: candidate.company?.name,
      joiningDate: formData.expectedJoiningDate || undefined,
    });
  } else if (selectedTemplate === "payment_confirmation") {
    generatedMsg = MESSAGE_TEMPLATES.payment_confirmation({
      name: candidate.name,
      amount: candidate.paymentAmount,
    });
  } else {
    generatedMsg = MESSAGE_TEMPLATES.follow_up({ name: candidate.name });
  }

  const waUrl = getWhatsAppUrl(candidate.phone, generatedMsg);

  return (
    <Drawer
      open={open}
      onOpenChange={onOpenChange}
      title={
        <div className="flex items-center gap-3">
          <span className="text-lg text-white font-black">{candidate.name}</span>
          <span className="text-xs font-mono text-slate-400">({candidate.candidateId})</span>
          {candidate.is90DayEligible && (
            <Badge variant="warning" className="animate-pulse">
              🎯 90 Days Complete
            </Badge>
          )}
        </div>
      }
      description={`${candidate.designation || "Candidate"} at ${candidate.company?.name || "Unassigned"}`}
      width="xl"
    >
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="w-full grid grid-cols-4 bg-slate-950/80">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="status">Status & Billing</TabsTrigger>
          <TabsTrigger value="whatsapp">WhatsApp</TabsTrigger>
          <TabsTrigger value="timeline">Timeline</TabsTrigger>
        </TabsList>

        {/* Tab 1: Overview & Personal Details */}
        <TabsContent value="overview" className="space-y-4 pt-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Personal Information
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Full Name *"
                value={formData.name || ""}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
              <Input
                label="Phone Number *"
                value={formData.phone || ""}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              />
              <Input
                label="Alternate Phone"
                value={formData.alternatePhone || ""}
                onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
              />
              <Input
                label="Email Address"
                value={formData.email || ""}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Placement Details
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Company (Client)"
                value={formData.companyId || ""}
                onChange={(e) => setFormData({ ...formData, companyId: parseInt(e.target.value) || null })}
              >
                <option value="">— Select Company —</option>
                {companies.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </Select>

              {isAdmin ? (
                <Select
                  label="Assigned Recruiter"
                  value={formData.recruiterId || ""}
                  onChange={(e) => setFormData({ ...formData, recruiterId: parseInt(e.target.value) || null })}
                >
                  <option value="">— Select Recruiter —</option>
                  {recruiters.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </Select>
              ) : (
                <Input
                  label="Assigned Recruiter"
                  value={
                    recruiters.find((r) => r.id === formData.recruiterId)?.name ||
                    candidate?.recruiter?.user?.fullName ||
                    "Unassigned"
                  }
                  disabled
                  helperText="Recruiter assignment is managed by Admin."
                />
              )}

              <Input
                label="Designation / Role"
                value={formData.designation || ""}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
              />

              <Input
                label="Annual CTC (₹)"
                type="number"
                value={formData.ctc || 0}
                onChange={(e) => setFormData({ ...formData, ctc: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Key Dates
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <Input
                label="Selection Date"
                type="date"
                value={formData.selectionDate || ""}
                onChange={(e) => setFormData({ ...formData, selectionDate: e.target.value })}
              />
              <Input
                label="Expected Joining"
                type="date"
                value={formData.expectedJoiningDate || ""}
                onChange={(e) => setFormData({ ...formData, expectedJoiningDate: e.target.value })}
              />
              <Input
                label="Actual Joining Date"
                type="date"
                value={formData.joiningDate || ""}
                onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
              />
            </div>
          </div>

          <Textarea
            label="Notes & Remarks"
            value={formData.notes || ""}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Candidate notes, interview feedback..."
          />
        </TabsContent>

        {/* Tab 2: Status & Billing */}
        <TabsContent value="status" className="space-y-4 pt-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Milestone & Retention Status
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Select
                label="Pipeline Status"
                value={formData.status || "Selected"}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              >
                <option value="Interview Scheduled">Interview Scheduled</option>
                <option value="Selected">Selected</option>
                <option value="Joined">Joined</option>
                <option value="Completed 30 Days">Completed 30 Days</option>
                <option value="Completed 60 Days">Completed 60 Days</option>
                <option value="Completed 90 Days">Completed 90 Days</option>
                <option value="Payment Pending">Payment Pending</option>
                <option value="Payment Received">Payment Received</option>
                <option value="Drop">Drop / Dropout</option>
              </Select>

              {isAdmin ? (
                <>
                  <Select
                    label="Payment Status"
                    value={formData.paymentStatus || "Pending"}
                    onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })}
                  >
                    <option value="Pending">Pending</option>
                    <option value="Invoiced">Invoiced</option>
                    <option value="Received">Received</option>
                    <option value="Overdue">Overdue</option>
                  </Select>

                  <Input
                    label="Placement Fee (₹)"
                    type="number"
                    value={formData.paymentAmount || 0}
                    onChange={(e) => setFormData({ ...formData, paymentAmount: parseFloat(e.target.value) || 0 })}
                  />

                  <Input
                    label="Payment Received Date"
                    type="date"
                    value={formData.paymentReceivedDate || ""}
                    onChange={(e) => setFormData({ ...formData, paymentReceivedDate: e.target.value })}
                  />

                  <Input
                    label="Invoice Number"
                    value={formData.invoiceNumber || ""}
                    placeholder="BW/2026-001"
                    onChange={(e) => setFormData({ ...formData, invoiceNumber: e.target.value })}
                  />

                  <Input
                    label="Invoice Date"
                    type="date"
                    value={formData.invoiceDate || ""}
                    onChange={(e) => setFormData({ ...formData, invoiceDate: e.target.value })}
                  />
                </>
              ) : (
                <div className="col-span-2 rounded-lg bg-slate-900/60 p-3 border border-slate-800 text-xs text-slate-400">
                  🔒 Commercial placement fees and payment invoicing are restricted to Admin Accounts.
                </div>
              )}
            </div>

            {formData.status === "Drop" && (
              <Textarea
                label="Drop Reason"
                value={formData.dropReason || ""}
                onChange={(e) => setFormData({ ...formData, dropReason: e.target.value })}
                placeholder="Why did the candidate drop or not join?"
              />
            )}
          </div>
        </TabsContent>

        {/* Tab 3: WhatsApp Messaging */}
        <TabsContent value="whatsapp" className="space-y-4 pt-2">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4 space-y-4">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              WhatsApp Integration
            </div>

            <Select
              label="Select Template"
              value={selectedTemplate}
              onChange={(e) => setSelectedTemplate(e.target.value)}
            >
              {waTemplates.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </Select>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Message Preview
              </label>
              <div className="rounded-xl border border-emerald-900/40 bg-emerald-950/20 p-4 text-xs font-mono whitespace-pre-wrap text-emerald-300 leading-relaxed">
                {generatedMsg}
              </div>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-emerald-900/40 hover:bg-emerald-500 transition-all w-full"
            >
              <MessageCircle className="h-4 w-4" />
              <span>Launch WhatsApp Chat</span>
            </a>
          </div>
        </TabsContent>

        {/* Tab 4: Timeline Audit Log */}
        <TabsContent value="timeline" className="space-y-4 pt-2">
          <div className="space-y-3">
            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
              Candidate Event Log
            </div>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-800">
              {candidate.timeline && candidate.timeline.length > 0 ? (
                candidate.timeline.map((evt) => (
                  <div key={evt.id} className="relative">
                    <div className="absolute -left-6 top-1 h-3 w-3 rounded-full bg-blue-500 ring-4 ring-slate-900" />
                    <div className="rounded-xl border border-slate-800/80 bg-slate-950/60 p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-200">{evt.title}</span>
                        <span className="text-[10px] text-slate-500">
                          {new Date(evt.eventDate).toLocaleString("en-IN")}
                        </span>
                      </div>
                      {evt.description && <p className="text-slate-400">{evt.description}</p>}
                      {evt.performedBy && (
                        <div className="text-[10px] text-blue-400 font-medium">
                          By: {evt.performedBy}
                        </div>
                      )}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-500 py-4">No events logged yet.</div>
              )}
            </div>
          </div>
        </TabsContent>
      </Tabs>

      {/* Footer Actions */}
      <div className="flex items-center justify-between border-t border-slate-800 pt-4 mt-6">
        {isAdmin ? (
          <Button
            variant="danger"
            size="sm"
            onClick={handleDelete}
            isLoading={isDeleting}
            className="text-xs"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Delete</span>
          </Button>
        ) : (
          <div />
        )}

        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button size="sm" onClick={handleSave} isLoading={isSaving}>
            <Save className="h-4 w-4" />
            <span>Save Changes</span>
          </Button>
        </div>
      </div>
    </Drawer>
  );
}

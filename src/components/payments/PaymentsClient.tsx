"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CircleDollarSign,
  Clock,
  CheckCircle2,
  FileText,
  AlertTriangle,
  MessageCircle,
  Mail,
  Download,
  Building2,
  Calendar,
  Sparkles,
  RefreshCw,
  ArrowUpRight,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { Select } from "../ui/Select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/Tabs";
import { getWhatsAppUrl, MESSAGE_TEMPLATES } from "@/lib/whatsapp";
import { generateInvoicePdf, numberToWords, COMPANY_INFO } from "@/lib/invoice";
import { toast } from "sonner";

interface PaymentCandidate {
  id: number;
  candidateId: string;
  name: string;
  phone: string;
  designation?: string | null;
  joiningDate?: string | null;
  paymentStatus: string;
  paymentAmount: number;
  paymentReceivedDate?: string | null;
  invoiceNumber?: string | null;
  invoiceDate?: string | null;
  daysCompleted: number;
  is90DayEligible: boolean;
  company?: {
    id: number;
    name: string;
    contactPhone?: string | null;
    contactEmail?: string | null;
    contactPerson?: string | null;
    address?: string | null;
  } | null;
  recruiter?: {
    user: { fullName: string };
  } | null;
}

export function PaymentsClient({
  pendingCandidates,
  receivedCandidates,
  allEligibleCandidates,
}: {
  pendingCandidates: PaymentCandidate[];
  receivedCandidates: PaymentCandidate[];
  allEligibleCandidates: PaymentCandidate[];
}) {
  const router = useRouter();

  // Invoice Generator State
  const [selectedCandidateId, setSelectedCandidateId] = useState<string>(
    pendingCandidates[0]?.id?.toString() || allEligibleCandidates[0]?.id?.toString() || ""
  );
  const [invoiceNumber, setInvoiceNumber] = useState(`BW/2026-00${pendingCandidates.length + 1}`);
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split("T")[0]);
  const [companyName, setCompanyName] = useState("");
  const [companyAddress, setCompanyAddress] = useState("");
  const [companyGstin, setCompanyGstin] = useState("");
  const [companyPan, setCompanyPan] = useState("");
  const [companyState, setCompanyState] = useState("Haryana");
  const [placeOfSupply, setPlaceOfSupply] = useState("GURUGRAM");
  const [candidateName, setCandidateName] = useState("");
  const [designation, setDesignation] = useState("");
  const [joiningDate, setJoiningDate] = useState("");
  const [baseAmount, setBaseAmount] = useState<number>(0);
  const [applyIgst, setApplyIgst] = useState(true);
  const [authorizedSignatory, setAuthorizedSignatory] = useState("Himanshu Malik");
  const [signatureData, setSignatureData] = useState<string>("");
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);

  // Sync selected candidate for Invoice tab
  const activeInvoiceCandidate = allEligibleCandidates.find(
    (c) => c.id.toString() === selectedCandidateId
  );

  React.useEffect(() => {
    if (activeInvoiceCandidate) {
      setCandidateName(activeInvoiceCandidate.name);
      setDesignation(activeInvoiceCandidate.designation || "Executive Placement");
      setJoiningDate(activeInvoiceCandidate.joiningDate ? activeInvoiceCandidate.joiningDate.split("T")[0] : "");
      setBaseAmount(activeInvoiceCandidate.paymentAmount || 0);
      setCompanyName(activeInvoiceCandidate.company?.name || "");
      setCompanyAddress(activeInvoiceCandidate.company?.address || "");
      setCompanyGstin(activeInvoiceCandidate.company?.contactEmail?.includes("0") ? activeInvoiceCandidate.company.contactEmail : "");
    }
  }, [activeInvoiceCandidate]);

  // Financial totals
  const totalPending = pendingCandidates.reduce((sum, c) => sum + c.paymentAmount, 0);
  const totalReceived = receivedCandidates.reduce((sum, c) => sum + c.paymentAmount, 0);
  const overdueCandidates = pendingCandidates.filter((c) => c.paymentStatus === "Overdue");
  const totalOverdue = overdueCandidates.reduce((sum, c) => sum + c.paymentAmount, 0);

  // Handle Mark Received
  const handleMarkReceived = async (candidateId: number) => {
    try {
      const res = await fetch("/api/payments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          candidateId,
          paymentMode: "Bank Transfer (NEFT/RTGS)",
        }),
      });

      if (res.ok) {
        toast.success("Payment marked as received!");
        router.refresh();
      } else {
        toast.error("Failed to record payment");
      }
    } catch {
      toast.error("Network error");
    }
  };

  // Handle Signature Upload
  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSignatureData(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  // Handle Generate PDF
  const handleDownloadInvoicePdf = () => {
    if (!candidateName || !companyName || baseAmount <= 0) {
      toast.error("Candidate Name, Client Company, and Amount are required.");
      return;
    }

    setIsGeneratingPdf(true);
    try {
      const doc = generateInvoicePdf({
        invoiceNumber,
        invoiceDate,
        candidateName,
        designation,
        joiningDate,
        companyName,
        companyAddress,
        companyGstin,
        companyPan,
        companyState,
        placeOfSupply,
        amount: baseAmount,
        applyIgst,
        authorizedSignatory,
        signatureImage: signatureData || undefined,
      });

      doc.save(`Invoice_${invoiceNumber.replace(/[\/\\]/g, "_")}_${candidateName.replace(/\s+/g, "_")}.pdf`);
      toast.success(`Tax Invoice ${invoiceNumber} downloaded!`);
    } catch (err) {
      console.error(err);
      toast.error("Failed to generate PDF invoice");
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  // Live tax calculations
  const igstAmount = applyIgst ? Math.round((baseAmount * COMPANY_INFO.igstRate) / 100) : 0;
  const totalPayableWithTax = baseAmount + igstAmount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Payments & Invoices
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Track 90-day retention payment collections, overdue accounts, and generate GST tax invoices.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-emerald-800/40 bg-emerald-950/20 p-4 relative overflow-hidden">
          <div className="text-xs text-emerald-300 font-medium">Total Collected</div>
          <div className="text-2xl font-black text-emerald-400 mt-1">
            ₹{totalReceived.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-emerald-300/70 mt-1">
            {receivedCandidates.length} settled placements
          </div>
        </div>

        <div className="rounded-2xl border border-amber-800/40 bg-amber-950/20 p-4 relative overflow-hidden">
          <div className="text-xs text-amber-300 font-medium">To Collect (90-Day Dues)</div>
          <div className="text-2xl font-black text-amber-400 mt-1">
            ₹{totalPending.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-amber-300/70 mt-1">
            {pendingCandidates.length} eligible client bills
          </div>
        </div>

        <div className="rounded-2xl border border-rose-800/40 bg-rose-950/20 p-4 relative overflow-hidden">
          <div className="text-xs text-rose-300 font-medium">Overdue (105+ Days)</div>
          <div className="text-2xl font-black text-rose-400 mt-1">
            ₹{totalOverdue.toLocaleString("en-IN")}
          </div>
          <div className="text-[11px] text-rose-300/70 mt-1">
            {overdueCandidates.length} accounts needing escalation
          </div>
        </div>

        <div className="rounded-2xl border border-blue-800/40 bg-blue-950/20 p-4 relative overflow-hidden">
          <div className="text-xs text-blue-300 font-medium">Collection Realization Rate</div>
          <div className="text-2xl font-black text-blue-400 mt-1">
            {totalPending + totalReceived > 0
              ? `${Math.round((totalReceived / (totalPending + totalReceived)) * 100)}%`
              : "0%"}
          </div>
          <div className="text-[11px] text-blue-300/70 mt-1">Cashflow efficiency</div>
        </div>
      </div>

      {/* Tabs */}
      <Tabs defaultValue="pending" className="w-full">
        <TabsList className="grid grid-cols-3 max-w-xl bg-slate-900">
          <TabsTrigger value="pending" icon={<Clock className="h-4 w-4 text-amber-400" />}>
            Pending Collections ({pendingCandidates.length})
          </TabsTrigger>
          <TabsTrigger value="received" icon={<CheckCircle2 className="h-4 w-4 text-emerald-400" />}>
            Received ({receivedCandidates.length})
          </TabsTrigger>
          <TabsTrigger value="invoice" icon={<FileText className="h-4 w-4 text-blue-400" />}>
            🧾 Generate Tax Invoice
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Pending Payments */}
        <TabsContent value="pending" className="space-y-4">
          {pendingCandidates.length === 0 ? (
            <Card className="border-slate-800 bg-slate-900/60 p-12 text-center">
              <div className="text-3xl mb-2">🎉</div>
              <div className="font-bold text-sm text-slate-200">No Pending Payments</div>
              <p className="text-xs text-slate-400 mt-1">
                All 90-day eligible candidates have been fully paid and reconciled!
              </p>
            </Card>
          ) : (
            <div className="grid grid-cols-1 gap-3.5">
              {pendingCandidates.map((c) => {
                const isOverdue = c.paymentStatus === "Overdue";
                const amountStr = `₹${c.paymentAmount.toLocaleString("en-IN")}`;
                const companyPhone = c.company?.contactPhone || c.phone;
                const companyEmail = c.company?.contactEmail || "";

                // WhatsApp URL to Company
                const waMsg = MESSAGE_TEMPLATES.payment_confirmation({
                  name: c.name,
                  amount: c.paymentAmount,
                });
                const waUrl = getWhatsAppUrl(companyPhone, waMsg);

                // Gmail Direct URL
                const mailSubject = encodeURIComponent(`Payment Follow-up: 90-Day Placement of ${c.name}`);
                const mailBody = encodeURIComponent(
                  `Dear Team,\n\nThis is to confirm that ${c.name} has successfully completed 90 days at your organization.\n\nAs per our agreement, the placement fee of Rs. ${c.paymentAmount.toLocaleString("en-IN")} is now due.\n\nKindly arrange the payment at your earliest convenience.\n\nBest regards,\nBLACK WOODS / RecruitPro CRM`
                );
                const gmailUrl = `https://mail.google.com/mail/?view=cm&to=${companyEmail}&su=${mailSubject}&body=${mailBody}`;

                return (
                  <Card
                    key={c.id}
                    className={`border ${
                      isOverdue ? "border-rose-500/50 bg-rose-950/10" : "border-amber-500/40 bg-slate-900/80"
                    } p-5 hover:border-blue-500/50 transition-all`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                      {/* Candidate & Company info */}
                      <div className="space-y-1">
                        <div className="flex items-center gap-2.5">
                          <span className="font-bold text-base text-white">{c.name}</span>
                          <span className="text-xs font-mono text-slate-400">({c.candidateId})</span>
                          <Badge variant={isOverdue ? "danger" : "warning"}>
                            {isOverdue ? "⚠️ Overdue (105+ Days)" : "⏳ 90 Days Completed"}
                          </Badge>
                        </div>

                        <div className="text-xs text-slate-300 flex flex-wrap items-center gap-x-4 gap-y-1">
                          <span className="flex items-center gap-1 font-semibold text-blue-300">
                            <Building2 className="h-3.5 w-3.5 text-blue-400" />
                            {c.company?.name || "Client Company"}
                          </span>
                          {c.company?.contactPerson && (
                            <span>SPOC: {c.company.contactPerson}</span>
                          )}
                          <span>📅 Joined: {c.joiningDate ? c.joiningDate.split("T")[0] : "—"}</span>
                          <span>⏳ {c.daysCompleted} days completed</span>
                        </div>

                        <div className="text-xs text-slate-400">
                          Recruiter: {c.recruiter?.user?.fullName || "Unassigned"}
                        </div>
                      </div>

                      {/* Financial Amount & Action Buttons */}
                      <div className="flex items-center gap-3">
                        <div className="text-right pr-3 border-r border-slate-800">
                          <div className="text-lg font-black text-emerald-400">{amountStr}</div>
                          <div className="text-[10px] text-slate-500">Placement Fee</div>
                        </div>

                        {/* WhatsApp Follow-up */}
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-emerald-950/40 hover:bg-emerald-500 transition-colors"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>WhatsApp</span>
                        </a>

                        {/* Email Follow-up */}
                        <a
                          href={gmailUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="flex items-center gap-1.5 rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white shadow-md shadow-rose-950/40 hover:bg-rose-500 transition-colors"
                        >
                          <Mail className="h-3.5 w-3.5" />
                          <span>Email</span>
                        </a>

                        {/* Mark Received */}
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() => handleMarkReceived(c.id)}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Mark Received</span>
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* Tab 2: Received Payments */}
        <TabsContent value="received" className="space-y-4">
          <Card className="border-slate-800 bg-slate-900/80">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <CardTitle className="text-base flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                Settled Placement Collections
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  <tr>
                    <th className="px-4 py-3">Candidate</th>
                    <th className="px-4 py-3">Client Company</th>
                    <th className="px-4 py-3">Invoice No</th>
                    <th className="px-4 py-3">Received Date</th>
                    <th className="px-4 py-3 text-right">Fee Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {receivedCandidates.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-800/40">
                      <td className="px-4 py-3 font-semibold text-slate-100">
                        {c.name}
                        <div className="text-[10px] font-mono text-slate-400">{c.candidateId}</div>
                      </td>
                      <td className="px-4 py-3 text-slate-200">{c.company?.name || "—"}</td>
                      <td className="px-4 py-3 font-mono text-blue-400">
                        {c.invoiceNumber || "BW/2026-REC"}
                      </td>
                      <td className="px-4 py-3 text-slate-300">
                        {c.paymentReceivedDate ? c.paymentReceivedDate.split("T")[0] : "—"}
                      </td>
                      <td className="px-4 py-3 text-right font-black text-emerald-400">
                        ₹{c.paymentAmount.toLocaleString("en-IN")}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 3: Official GST Tax Invoice Generator */}
        <TabsContent value="invoice" className="space-y-6">
          <Card className="border-slate-800 bg-slate-900/70">
            <CardHeader className="pb-4 border-b border-slate-800/80">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <FileText className="h-4 w-4 text-blue-400" />
                    GST Tax Invoice Builder (SAC 998512)
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Generate official Indian GST Tax Invoices in PDF format with automatic calculations & signature
                  </CardDescription>
                </div>

                <Button
                  size="lg"
                  onClick={handleDownloadInvoicePdf}
                  isLoading={isGeneratingPdf}
                  className="shadow-blue-500/25 bg-blue-600 hover:bg-blue-500"
                >
                  <Download className="h-4 w-4" />
                  <span>Download Tax Invoice PDF</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {/* Step 1: Select Candidate */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Step 1 — Select Candidate for Billing
                </div>

                <Select
                  value={selectedCandidateId}
                  onChange={(e) => setSelectedCandidateId(e.target.value)}
                >
                  {allEligibleCandidates.map((c) => (
                    <option key={c.id} value={c.id.toString()}>
                      {c.name} — {c.candidateId} ({c.company?.name || "Client"}) — ₹{c.paymentAmount.toLocaleString("en-IN")}
                    </option>
                  ))}
                </Select>
              </div>

              {/* Step 2: Invoice Metadata & Client Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Left: Invoice Metadata */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Step 2 — Invoice Details
                  </div>

                  <Input
                    label="Tax Invoice Number"
                    value={invoiceNumber}
                    onChange={(e) => setInvoiceNumber(e.target.value)}
                  />

                  <Input
                    label="Invoice Date"
                    type="date"
                    value={invoiceDate}
                    onChange={(e) => setInvoiceDate(e.target.value)}
                  />

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-400 pt-2 border-t border-slate-800">
                    <div>SAC Code: <span className="text-slate-200 font-mono">998512</span></div>
                    <div>State Code: <span className="text-slate-200 font-mono">06 (Haryana)</span></div>
                  </div>
                </div>

                {/* Right: Client Details */}
                <div className="rounded-xl border border-slate-800 bg-slate-950 p-4 space-y-3">
                  <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                    Step 3 — Client Company (Billed To)
                  </div>

                  <Input
                    label="Company Name *"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                  />

                  <Textarea
                    label="Full Billing Address"
                    value={companyAddress}
                    onChange={(e) => setCompanyAddress(e.target.value)}
                    placeholder="Full address with city, state, pin..."
                  />

                  <div className="grid grid-cols-2 gap-3">
                    <Input
                      label="Client GSTIN"
                      value={companyGstin}
                      onChange={(e) => setCompanyGstin(e.target.value)}
                      placeholder="06AADCD4946L2ZD"
                    />
                    <Input
                      label="Place of Supply"
                      value={placeOfSupply}
                      onChange={(e) => setPlaceOfSupply(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              {/* Step 3: Candidate & Pricing Breakdown */}
              <div className="rounded-xl border border-slate-800 bg-slate-950 p-5 space-y-4">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Step 4 — Placement Service & GST Calculations
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <Input
                    label="Candidate Name *"
                    value={candidateName}
                    onChange={(e) => setCandidateName(e.target.value)}
                  />
                  <Input
                    label="Process / Designation"
                    value={designation}
                    onChange={(e) => setDesignation(e.target.value)}
                  />
                  <Input
                    label="Date of Joining"
                    type="date"
                    value={joiningDate}
                    onChange={(e) => setJoiningDate(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                  <Input
                    label="Base Placement Amount (₹) *"
                    type="number"
                    value={baseAmount}
                    onChange={(e) => setBaseAmount(parseFloat(e.target.value) || 0)}
                  />

                  <div className="flex items-center gap-2 pt-6">
                    <input
                      type="checkbox"
                      id="applyIgst"
                      checked={applyIgst}
                      onChange={(e) => setApplyIgst(e.target.checked)}
                      className="h-4 w-4 rounded border-slate-700 bg-slate-900 text-blue-600 focus:ring-blue-500"
                    />
                    <label htmlFor="applyIgst" className="text-xs font-semibold text-slate-200">
                      Apply IGST @ 18%
                    </label>
                  </div>

                  <Input
                    label="Authorized Signatory"
                    value={authorizedSignatory}
                    onChange={(e) => setAuthorizedSignatory(e.target.value)}
                  />
                </div>

                {/* Calculation Live Summary Box */}
                <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center sm:text-left">
                    <div>
                      <div className="text-[11px] text-slate-400 uppercase font-medium">Base Amount</div>
                      <div className="text-lg font-bold text-slate-100 mt-0.5">
                        ₹{baseAmount.toLocaleString("en-IN")}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 uppercase font-medium">IGST (18%)</div>
                      <div className="text-lg font-bold text-amber-400 mt-0.5">
                        ₹{igstAmount.toLocaleString("en-IN")}
                      </div>
                    </div>

                    <div>
                      <div className="text-[11px] text-slate-400 uppercase font-medium">Total Payable</div>
                      <div className="text-xl font-black text-emerald-400 mt-0.5">
                        ₹{totalPayableWithTax.toLocaleString("en-IN")}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 pt-3 border-t border-slate-800 text-xs text-slate-300">
                    <span className="font-semibold text-slate-400">Amount in Words: </span>
                    <span className="font-mono text-emerald-300">{numberToWords(totalPayableWithTax)}</span>
                  </div>
                </div>

                {/* Digital Signature Upload */}
                <div className="space-y-2 pt-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Authorized Signature (Optional Image)
                  </label>
                  <input
                    type="file"
                    accept="image/png, image/jpeg"
                    onChange={handleSignatureUpload}
                    className="text-xs text-slate-400 file:mr-4 file:rounded-xl file:border-0 file:bg-slate-800 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-slate-200 hover:file:bg-slate-700"
                  />
                  {signatureData && (
                    <div className="mt-2 p-2 bg-slate-900 border border-slate-800 rounded-lg inline-block">
                      <img src={signatureData} alt="Signature Preview" className="h-10 object-contain" />
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

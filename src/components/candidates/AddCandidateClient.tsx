"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  UserPlus,
  FileSpreadsheet,
  Upload,
  Download,
  Save,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  Sparkles,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../ui/Tabs";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/Card";
import { Input, Textarea } from "../ui/Input";
import { Select } from "../ui/Select";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { CRM_COLUMNS, autoGuessColumnMapping } from "@/lib/fuzzy";
import { toast } from "sonner";

export function AddCandidateClient({
  companies,
  recruiters,
  userRecruiterId,
  isAdmin = false,
}: {
  companies: { id: number; name: string }[];
  recruiters: { id: number; name: string }[];
  userRecruiterId?: number | null;
  isAdmin?: boolean;
}) {
  const router = useRouter();

  // Tab 1: Single Form State
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    alternatePhone: "",
    email: "",
    companyId: "",
    recruiterId: userRecruiterId ? userRecruiterId.toString() : "",
    designation: "",
    ctc: "",
    selectionDate: new Date().toISOString().split("T")[0],
    expectedJoiningDate: "",
    joiningDate: "",
    status: "Selected",
    paymentAmount: "",
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Tab 2: Bulk Import State
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<any[]>([]);
  const [columnMapping, setColumnMapping] = useState<Record<string, string>>({});
  const [defaultCompany, setDefaultCompany] = useState("");
  const [defaultRecruiter, setDefaultRecruiter] = useState(userRecruiterId ? userRecruiterId.toString() : "");
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<{
    successCount: number;
    failedCount: number;
    errors: string[];
  } | null>(null);

  // Handle Single Form Submit
  const handleSingleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.phone) {
      toast.error("Candidate Name and Phone Number are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/candidates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create candidate");
      } else {
        toast.success(`Candidate ${data.candidate.candidateId} created!`);
        router.push("/candidates");
        router.refresh();
      }
    } catch {
      toast.error("Network error while creating candidate");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle File Upload for Bulk Import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const uploaded = e.target.files?.[0];
    if (!uploaded) return;

    setFile(uploaded);
    setImportResult(null);

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsName = wb.SheetNames[0];
        const ws = wb.Sheets[wsName];
        const rawJson: any[] = XLSX.utils.sheet_to_json(ws);
        if (rawJson.length === 0) {
          toast.error("Spreadsheet has no data rows.");
          return;
        }

        // Clean and normalize all keys in all rows
        const cleanRows = rawJson
          .map((row) => {
            const cleanRow: Record<string, any> = {};
            for (const [k, v] of Object.entries(row)) {
              const tk = String(k || "").trim();
              if (tk && !tk.startsWith("__EMPTY")) {
                cleanRow[tk] = typeof v === "string" ? v.trim() : v;
              }
            }
            return cleanRow;
          })
          .filter((r) => Object.keys(r).length > 0);

        // Extract clean unique headers from rows
        const headerSet = new Set<string>();
        cleanRows.forEach((r) => Object.keys(r).forEach((k) => headerSet.add(k)));
        const fileHeaders = Array.from(headerSet);

        setHeaders(fileHeaders);
        setRawRows(cleanRows);

        // Run fuzzy guess
        const guessed = autoGuessColumnMapping(fileHeaders);
        setColumnMapping(guessed);
        toast.success(`Parsed ${cleanRows.length} candidate rows. Auto-mapped columns!`);
      } catch (err) {
        toast.error("Failed to parse Excel file. Please ensure valid .xlsx / .csv format.");
      }
    };
    reader.readAsBinaryString(uploaded);
  };

  // Handle Bulk Import Execute
  const handleExecuteImport = async () => {
    if (rawRows.length === 0) return;

    // Transform raw rows using columnMapping
    const mappedRows = rawRows.map((rawRow) => {
      const rowObj: Record<string, any> = {};
      for (const [fileCol, crmKey] of Object.entries(columnMapping)) {
        if (crmKey) {
          rowObj[crmKey] = rawRow[fileCol];
        }
      }
      return rowObj;
    });

    setIsImporting(true);
    try {
      const res = await fetch("/api/candidates/bulk-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rows: mappedRows,
          defaultCompanyId: defaultCompany,
          defaultRecruiterId: defaultRecruiter,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Bulk import failed");
      } else {
        setImportResult(data);
        toast.success(`Successfully imported ${data.successCount} candidates!`);
        router.refresh();
      }
    } catch {
      toast.error("Network error during bulk import");
    } finally {
      setIsImporting(false);
    }
  };

  // Download Sample Template
  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Candidate Name": "Rohit Sen",
        "Phone Number": "9811223344",
        "Email Address": "rohit.sen@gmail.com",
        Company: "TechCorp Solutions",
        Designation: "Full Stack Engineer",
        "Recruiter Name": "Neha Sharma",
        "Annual CTC": 1400000,
        "Selection Date": "2026-02-01",
        "Joining Date": "2026-02-15",
        Status: "Joined",
        "Placement Fee": 70000,
        Notes: "Direct hire placement",
      },
    ];

    const worksheet = XLSX.utils.json_to_sheet(templateData);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Template");
    XLSX.writeFile(workbook, "RecruitPro_Bulk_Candidate_Template.xlsx");
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
          Add Candidates
        </h1>
        <p className="text-xs md:text-sm text-slate-400 mt-1">
          Register individual candidates or bulk-import client spreadsheets with AI fuzzy matching.
        </p>
      </div>

      <Tabs defaultValue="single" className="w-full">
        <TabsList className="grid grid-cols-2 max-w-md bg-slate-900">
          <TabsTrigger value="single" icon={<UserPlus className="h-4 w-4" />}>
            Single Candidate Form
          </TabsTrigger>
          <TabsTrigger value="bulk" icon={<FileSpreadsheet className="h-4 w-4" />}>
            Smart Excel / CSV Import
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Single Candidate Form */}
        <TabsContent value="single">
          <form onSubmit={handleSingleSubmit} className="space-y-6">
            {/* Personal Information */}
            <Card className="border-slate-800 bg-slate-900/60">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300">
                  👤 Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <Input
                  label="Candidate Full Name *"
                  placeholder="e.g. Rahul Sharma"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
                <Input
                  label="Phone Number *"
                  placeholder="10-digit mobile number"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
                <Input
                  label="Alternate Phone"
                  placeholder="Secondary / WhatsApp"
                  value={formData.alternatePhone}
                  onChange={(e) => setFormData({ ...formData, alternatePhone: e.target.value })}
                />
                <Input
                  label="Email Address"
                  type="email"
                  placeholder="candidate@email.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <Input
                  label="Designation / Role"
                  placeholder="e.g. Senior Backend Engineer"
                  value={formData.designation}
                  onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                />
                <Input
                  label="Annual CTC (₹)"
                  type="number"
                  placeholder="e.g. 1500000"
                  value={formData.ctc}
                  onChange={(e) => {
                    const ctcVal = parseFloat(e.target.value) || 0;
                    setFormData({
                      ...formData,
                      ctc: e.target.value,
                      paymentAmount: ctcVal > 0 && !formData.paymentAmount ? Math.round(ctcVal * 0.0833).toString() : formData.paymentAmount,
                    });
                  }}
                />
              </CardContent>
            </Card>

            {/* Placement & Recruiter Assignment */}
            <Card className="border-slate-800 bg-slate-900/60">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300">
                  🏢 Placement & Sourcing
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <Select
                  label="Client Company"
                  value={formData.companyId}
                  onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
                >
                  <option value="">— Select Client Company —</option>
                  {companies.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>

                {isAdmin ? (
                  <Select
                    label="Assigned Recruiter"
                    value={formData.recruiterId}
                    onChange={(e) => setFormData({ ...formData, recruiterId: e.target.value })}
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
                    value={recruiters.find((r) => r.id.toString() === formData.recruiterId)?.name || "Myself"}
                    disabled
                  />
                )}

                <Select
                  label="Initial Pipeline Status"
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                >
                  <option value="Interview Scheduled">Interview Scheduled</option>
                  <option value="Selected">Selected / Offered</option>
                  <option value="Joined">Joined</option>
                </Select>

                <Input
                  label="Selection Date"
                  type="date"
                  value={formData.selectionDate}
                  onChange={(e) => setFormData({ ...formData, selectionDate: e.target.value })}
                />

                <Input
                  label="Expected Joining Date"
                  type="date"
                  value={formData.expectedJoiningDate}
                  onChange={(e) => setFormData({ ...formData, expectedJoiningDate: e.target.value })}
                />

                <Input
                  label="Actual Joining Date (Sets 90-day timer)"
                  type="date"
                  value={formData.joiningDate}
                  onChange={(e) => setFormData({ ...formData, joiningDate: e.target.value })}
                />
              </CardContent>
            </Card>

            {/* Fee & Remarks */}
            <Card className="border-slate-800 bg-slate-900/60">
              <CardHeader className="pb-3 border-b border-slate-800/80">
                <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300">
                  {isAdmin ? "💰 Commercial Fee & Notes" : "📝 Candidate Notes & Remarks"}
                </CardTitle>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                {isAdmin && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Input
                      label="Expected Placement Fee (₹) *"
                      type="number"
                      placeholder="e.g. 75000"
                      value={formData.paymentAmount}
                      onChange={(e) => setFormData({ ...formData, paymentAmount: e.target.value })}
                      helperText="Typically 8.33% of CTC or fixed placement fee."
                    />
                  </div>
                )}

                <Textarea
                  label="Candidate Remarks & History"
                  placeholder="Interview rounds, SPOC notes, notice period details..."
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                />
              </CardContent>
            </Card>

            <div className="flex items-center justify-end gap-3">
              <Button type="button" variant="outline" onClick={() => router.push("/candidates")}>
                Cancel
              </Button>
              <Button type="submit" size="lg" isLoading={isSubmitting} className="shadow-blue-500/25">
                <Save className="h-4 w-4" />
                <span>Save & Register Candidate</span>
              </Button>
            </div>
          </form>
        </TabsContent>

        {/* Tab 2: Smart Bulk Excel Import */}
        <TabsContent value="bulk" className="space-y-6">
          <Card className="border-slate-800 bg-slate-900/60">
            <CardHeader className="pb-3 border-b border-slate-800/80">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div>
                  <CardTitle className="text-base flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-blue-400" />
                    AI Fuzzy Column Matching Importer
                  </CardTitle>
                  <CardDescription className="text-xs">
                    Upload client Excel files with arbitrary headers (e.g. DOJ, Emp Name, Payout, Package)
                  </CardDescription>
                </div>
                <Button variant="outline" size="sm" onClick={handleDownloadTemplate}>
                  <Download className="h-3.5 w-3.5" />
                  <span>Download Sample Template</span>
                </Button>
              </div>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              {/* Drag and Drop Zone */}
              <div className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 bg-slate-950/60 p-8 text-center hover:border-blue-500/50 transition-colors">
                <Upload className="h-10 w-10 text-blue-400 mb-3 animate-bounce" />
                <div className="font-bold text-sm text-slate-200">
                  {file ? file.name : "Upload Excel or CSV spreadsheet"}
                </div>
                <p className="text-xs text-slate-400 mt-1 max-w-sm">
                  Drag and drop your spreadsheet here or click to browse (.xlsx, .xls, .csv)
                </p>

                <label className="mt-4 cursor-pointer">
                  <span className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white shadow-md shadow-blue-500/20 hover:bg-blue-500 transition-colors">
                    Browse File
                  </span>
                  <input
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {/* Column Mapping Section (Appears after file parsed) */}
              {headers.length > 0 && (
                <div className="space-y-4 rounded-2xl border border-slate-800 bg-slate-950/80 p-5 animate-in fade-in">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="text-sm font-bold text-slate-200">
                        Detected Columns & Mapping
                      </div>
                      <p className="text-xs text-slate-400">
                        Verify mapped fields or change matching destinations
                      </p>
                    </div>
                    <Badge variant="success">{rawRows.length} Rows Found</Badge>
                  </div>

                  {/* Fallback Defaults */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 rounded-xl bg-slate-900 border border-slate-800">
                    <Select
                      label="Default Company (if missing in row)"
                      value={defaultCompany}
                      onChange={(e) => setDefaultCompany(e.target.value)}
                    >
                      <option value="">— Auto-create from row —</option>
                      {companies.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </Select>

                    <Select
                      label="Default Recruiter (if missing in row)"
                      value={defaultRecruiter}
                      onChange={(e) => setDefaultRecruiter(e.target.value)}
                    >
                      <option value="">— Unassigned —</option>
                      {recruiters.map((r) => (
                        <option key={r.id} value={r.id}>
                          {r.name}
                        </option>
                      ))}
                    </Select>
                  </div>

                  {/* Mapping Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                    {headers.map((header) => (
                      <div
                        key={header}
                        className="rounded-xl border border-slate-800 bg-slate-900 p-3 space-y-1.5"
                      >
                        <div className="text-xs font-semibold text-slate-300 truncate" title={header}>
                          📄 {header}
                        </div>
                        <select
                          value={columnMapping[header] || ""}
                          onChange={(e) =>
                            setColumnMapping({
                              ...columnMapping,
                              [header]: e.target.value,
                            })
                          }
                          className="h-8 w-full rounded-lg border border-slate-700 bg-slate-950 px-2 text-xs text-slate-200 focus:outline-none focus:ring-1 focus:ring-blue-500"
                        >
                          <option value="">(Ignore Column)</option>
                          {CRM_COLUMNS.map((crm) => (
                            <option key={crm.key} value={crm.key}>
                              {crm.label} {crm.required ? "*" : ""}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>

                  <div className="pt-3 border-t border-slate-800 flex justify-end">
                    <Button
                      size="lg"
                      onClick={handleExecuteImport}
                      isLoading={isImporting}
                      className="shadow-emerald-500/25 bg-emerald-600 hover:bg-emerald-500"
                    >
                      <span>Import {rawRows.length} Candidates</span>
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}

              {/* Import Results Banner */}
              {importResult && (
                <div className="rounded-2xl border border-slate-800 bg-slate-950 p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                    <span className="font-bold text-sm text-slate-200">
                      Import Complete: {importResult.successCount} candidates imported
                    </span>
                  </div>

                  {importResult.failedCount > 0 && (
                    <div className="text-xs text-rose-400 space-y-1">
                      <div>Failed: {importResult.failedCount} rows</div>
                      <div className="max-h-32 overflow-y-auto p-2 bg-slate-900 rounded-lg font-mono">
                        {importResult.errors.map((err, i) => (
                          <div key={i}>{err}</div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Button size="sm" onClick={() => router.push("/candidates")}>
                    View in Pipeline
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

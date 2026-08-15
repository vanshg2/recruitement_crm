"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Trophy,
  UserPlus,
  Users,
  Eye,
  EyeOff,
  KeyRound,
  ShieldCheck,
  Copy,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardContent } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Input } from "../ui/Input";
import { Dialog } from "../ui/Dialog";
import { toast } from "sonner";

export interface RecruiterStats {
  id: number;
  userId: number;
  name: string;
  username: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  targetMonthly: number;
  total: number;
  active: number;
  joined: number;
  drops: number;
  revenue: number;
  conversion: number;
}

export function RecruitersClient({
  recruiters,
  isAdmin = false,
}: {
  recruiters: RecruiterStats[];
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const [modalOpen, setModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createdCredentials, setCreatedCredentials] = useState<{ username: string; password: string; name: string } | null>(null);
  const [copied, setCopied] = useState(false);

  const [form, setForm] = useState({
    username: "",
    password: "",
    fullName: "",
    email: "",
    phone: "",
    department: "",
    specialization: "",
    targetMonthly: "10",
  });

  const resetForm = () => {
    setForm({
      username: "",
      password: "",
      fullName: "",
      email: "",
      phone: "",
      department: "",
      specialization: "",
      targetMonthly: "10",
    });
    setShowPassword(false);
    setCreatedCredentials(null);
    setCopied(false);
  };

  const handleAddRecruiter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.username || !form.password || !form.fullName || !form.email) {
      toast.error("Please fill all required fields.");
      return;
    }
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/recruiters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to create recruiter");
      } else {
        // Show credentials summary before closing
        setCreatedCredentials({
          name: form.fullName,
          username: form.username,
          password: form.password,
        });
        toast.success(`✅ Recruiter account for ${form.fullName} created!`);
        router.refresh();
      }
    } catch {
      toast.error("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyCredentials = () => {
    if (!createdCredentials) return;
    const text = `RecruitPro CRM Login\nName: ${createdCredentials.name}\nUsername: ${createdCredentials.username}\nPassword: ${createdCredentials.password}\nURL: http://localhost:3000/login`;
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      toast.success("Credentials copied to clipboard!");
      setTimeout(() => setCopied(false), 3000);
    });
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Recruiter Leaderboard
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Monitor recruiter placement velocity, conversion rates, and revenue attribution.
          </p>
        </div>

        {isAdmin && (
          <Button size="sm" onClick={() => { resetForm(); setModalOpen(true); }}>
            <UserPlus className="h-4 w-4" />
            <span>Create Recruiter Login</span>
          </Button>
        )}
      </div>

      {/* Leaderboard Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {recruiters.map((r, index) => (
          <Card
            key={r.id}
            className={`border ${
              index === 0
                ? "border-yellow-500/40 bg-gradient-to-b from-yellow-950/20 to-slate-900"
                : "border-slate-800 bg-slate-900/80"
            } p-5 space-y-4 relative overflow-hidden`}
          >
            {/* Rank badge */}
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl font-black text-sm ${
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
                  <div className="font-bold text-base text-white">{r.name}</div>
                  <div className="text-xs text-slate-400">@{r.username} · {r.department}</div>
                </div>
              </div>

              {index === 0 && (
                <Badge variant="warning" className="animate-pulse">
                  🏆 Top Performer
                </Badge>
              )}
            </div>

            {/* Metrics */}
            <div className="grid grid-cols-3 gap-2 rounded-xl bg-slate-950/80 p-3 text-center border border-slate-800/80">
              <div>
                <div className="text-xs text-slate-400">Total Sourced</div>
                <div className="text-base font-bold text-slate-100 mt-0.5">{r.total}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Working</div>
                <div className="text-base font-bold text-emerald-400 mt-0.5">{r.joined}</div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Conversion</div>
                <div className="text-base font-bold text-blue-400 mt-0.5">{r.conversion}%</div>
              </div>
            </div>

            {/* Financial Revenue (Admin only) */}
            {isAdmin && (
              <div className="flex items-center justify-between pt-2 border-t border-slate-800/80 text-xs">
                <span className="text-slate-400">Attributed Revenue:</span>
                <span className="font-black text-emerald-400 text-sm">
                  ₹{r.revenue.toLocaleString("en-IN")}
                </span>
              </div>
            )}
          </Card>
        ))}
      </div>

      {/* Full Leaderboard Table */}
      <Card className="border-slate-800 bg-slate-900/80">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <CardTitle className="text-base flex items-center gap-2">
            <Trophy className="h-4 w-4 text-yellow-400" />
            Comprehensive Team Analytics
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="border-b border-slate-800 text-[11px] font-bold uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Rank</th>
                <th className="px-4 py-3">Recruiter</th>
                <th className="px-4 py-3">Specialization</th>
                <th className="px-4 py-3 text-center">Total</th>
                <th className="px-4 py-3 text-center">Joined</th>
                <th className="px-4 py-3 text-center">Drops</th>
                <th className="px-4 py-3 text-center">Conversion</th>
                {isAdmin && <th className="px-4 py-3 text-right">Revenue Generated</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {recruiters.map((r, idx) => (
                <tr key={r.id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-bold text-slate-400">#{idx + 1}</td>
                  <td className="px-4 py-3 font-semibold text-slate-100">
                    {r.name}
                    <div className="text-[10px] text-slate-500">@{r.username}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-300">{r.specialization || "General"}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-200">{r.total}</td>
                  <td className="px-4 py-3 text-center font-bold text-emerald-400">{r.joined}</td>
                  <td className="px-4 py-3 text-center text-rose-400">{r.drops}</td>
                  <td className="px-4 py-3 text-center font-semibold text-blue-400">
                    {r.conversion}%
                  </td>
                  {isAdmin && (
                    <td className="px-4 py-3 text-right font-black text-emerald-400">
                      ₹{r.revenue.toLocaleString("en-IN")}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      {/* Create Recruiter Login Dialog */}
      <Dialog
        open={modalOpen}
        onOpenChange={(open) => {
          if (!open) resetForm();
          setModalOpen(open);
        }}
        title="Create Recruiter Login"
        description="Generate a new recruiter user account with login credentials for the CRM system."
      >
        {createdCredentials ? (
          /* ✅ Success: Show Credentials Summary */
          <div className="space-y-5">
            <div className="flex items-center gap-3 rounded-xl bg-emerald-950/40 border border-emerald-600/30 p-4">
              <ShieldCheck className="h-8 w-8 text-emerald-400 shrink-0" />
              <div>
                <div className="font-bold text-emerald-300 text-sm">Account Created Successfully</div>
                <div className="text-xs text-emerald-300/70 mt-0.5">
                  Share these credentials with {createdCredentials.name}.
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-700 bg-slate-950 p-4 space-y-3 font-mono text-sm">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 text-xs uppercase tracking-wider font-sans">Full Name</span>
                <span className="text-slate-100 font-semibold">{createdCredentials.name}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-slate-400 text-xs uppercase tracking-wider font-sans">Username</span>
                <span className="text-blue-300 font-bold">{createdCredentials.username}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-slate-400 text-xs uppercase tracking-wider font-sans">Password</span>
                <span className="text-amber-300 font-bold">{createdCredentials.password}</span>
              </div>
              <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                <span className="text-slate-400 text-xs uppercase tracking-wider font-sans">Role</span>
                <Badge variant="default">Recruiter</Badge>
              </div>
            </div>

            <div className="flex gap-3">
              <Button
                variant="outline"
                className="flex-1"
                onClick={handleCopyCredentials}
              >
                {copied ? (
                  <><CheckCircle2 className="h-4 w-4 text-emerald-400" /> Copied!</>
                ) : (
                  <><Copy className="h-4 w-4" /> Copy Credentials</>
                )}
              </Button>
              <Button
                className="flex-1"
                onClick={() => {
                  resetForm();
                  setModalOpen(false);
                }}
              >
                Done
              </Button>
            </div>

            <p className="text-[11px] text-slate-500 text-center">
              ⚠️ Store these credentials safely. The password cannot be recovered later.
            </p>
          </div>
        ) : (
          /* 📝 Create Form */
          <form onSubmit={handleAddRecruiter} className="space-y-4">
            {/* Login Credentials Section */}
            <div className="rounded-xl border border-slate-700/60 bg-slate-950/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400 mb-1">
                <KeyRound className="h-3.5 w-3.5" />
                Login Credentials
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Login Username *"
                  placeholder="e.g. priya.sharma"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value.toLowerCase().replace(/\s/g, ".") })}
                  helperText="Lowercase only, no spaces"
                  required
                />
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Initial Password *
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      placeholder="Min. 6 characters"
                      value={form.password}
                      onChange={(e) => setForm({ ...form, password: e.target.value })}
                      required
                      className="h-9 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 pr-10 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-200 transition-colors"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500">Recruiter can change this from Settings.</p>
                </div>
              </div>
            </div>

            {/* Personal Profile Section */}
            <div className="rounded-xl border border-slate-700/60 bg-slate-950/60 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-purple-400 mb-1">
                <Users className="h-3.5 w-3.5" />
                Personal Profile
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Input
                  label="Full Name *"
                  placeholder="e.g. Priya Sharma"
                  value={form.fullName}
                  onChange={(e) => setForm({ ...form, fullName: e.target.value })}
                  required
                />
                <Input
                  label="Email Address *"
                  type="email"
                  placeholder="priya@company.com"
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  required
                />
                <Input
                  label="Phone Number"
                  type="tel"
                  placeholder="+91 98765 43210"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
                <Input
                  label="Department"
                  placeholder="e.g. IT & Software"
                  value={form.department}
                  onChange={(e) => setForm({ ...form, department: e.target.value })}
                />
                <Input
                  label="Specialization"
                  placeholder="e.g. Full Stack, AI/ML"
                  value={form.specialization}
                  onChange={(e) => setForm({ ...form, specialization: e.target.value })}
                />
                <Input
                  label="Monthly Placement Target"
                  type="number"
                  placeholder="10"
                  value={form.targetMonthly}
                  onChange={(e) => setForm({ ...form, targetMonthly: e.target.value })}
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" isLoading={isSubmitting}>
                <UserPlus className="h-4 w-4" />
                Create Recruiter Account
              </Button>
            </div>
          </form>
        )}
      </Dialog>
    </div>
  );
}

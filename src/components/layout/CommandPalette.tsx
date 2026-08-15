"use client";

import React, { useEffect, useState } from "react";
import { Search, User, Building2, Briefcase, Plus, FileText, Bell } from "lucide-react";
import { useRouter } from "next/navigation";

export function CommandPalette({
  open,
  onOpenChange,
  role = "admin",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  role?: string;
}) {
  const [query, setQuery] = useState("");
  const router = useRouter();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        onOpenChange(!open);
      }
      if (e.key === "Escape" && open) {
        onOpenChange(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, onOpenChange]);

  if (!open) return null;

  const quickActions = [
    { label: "Add New Candidate", icon: Plus, href: "/candidates/add", category: "Action" },
    { label: "View Candidate Pipeline", icon: User, href: "/candidates", category: "Page" },
    { label: "Payment Tracking & Invoices", icon: FileText, href: "/payments", category: "Page", adminOnly: true },
    { label: "Recruiter Leaderboard", icon: Briefcase, href: "/recruiters", category: "Page" },
    { label: "Client Companies Directory", icon: Building2, href: "/companies", category: "Page" },
    { label: "90-Day Milestone Alerts", icon: Bell, href: "/notifications", category: "Page" },
  ];

  const visibleActions = quickActions.filter(
    (a) => !a.adminOnly || role === "admin" || role === "manager"
  );

  const filtered = visibleActions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  const navigate = (href: string) => {
    onOpenChange(false);
    setQuery("");
    router.push(href);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24 p-4">
      <div
        className="fixed inset-0 bg-black/70 backdrop-blur-sm animate-in fade-in"
        onClick={() => onOpenChange(false)}
      />

      <div className="relative z-50 w-full max-w-xl overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 text-slate-100 shadow-2xl animate-in zoom-in-95 duration-150">
        <div className="flex items-center border-b border-slate-800 px-4 py-3">
          <Search className="mr-3 h-5 w-5 text-slate-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command, candidate name, or page..."
            className="w-full bg-transparent text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none"
            autoFocus
          />
          <kbd className="rounded bg-slate-800 px-2 py-0.5 text-[10px] font-mono text-slate-400 border border-slate-700">
            ESC
          </kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Navigation & Actions
          </div>
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-sm text-slate-400">No matching commands found.</div>
          ) : (
            filtered.map((item, idx) => {
              const Icon = item.icon;
              return (
                <button
                  key={idx}
                  onClick={() => navigate(item.href)}
                  className="flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm text-slate-200 hover:bg-blue-600/20 hover:text-blue-300 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-slate-800 p-1.5 text-slate-300">
                      <Icon className="h-4 w-4" />
                    </div>
                    <span className="font-medium">{item.label}</span>
                  </div>
                  <span className="text-xs text-slate-400">{item.category}</span>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}

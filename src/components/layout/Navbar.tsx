"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bell,
  Search,
  Plus,
  LogOut,
  User,
  Settings,
  Sparkles,
  RefreshCw,
} from "lucide-react";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { CommandPalette } from "./CommandPalette";

export interface NavbarProps {
  user?: {
    id: number;
    fullName: string;
    username: string;
    role: string;
  } | null;
  unreadCount?: number;
}

export function Navbar({ user, unreadCount = 0 }: NavbarProps) {
  const [cmdOpen, setCmdOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleRunMilestones = async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch("/api/milestones/run", { method: "POST" });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setIsRefreshing(false);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 flex h-16 w-full items-center justify-between border-b border-slate-800 bg-slate-950/80 px-6 backdrop-blur-xl">
        {/* Left: Branding & Quick Search */}
        <div className="flex items-center gap-6">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-md shadow-blue-500/20 group-hover:scale-105 transition-transform">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-extrabold tracking-tight bg-gradient-to-r from-blue-400 via-indigo-200 to-white bg-clip-text text-transparent">
                RecruitPro
              </span>
              <span className="text-[10px] font-medium tracking-widest text-slate-400 uppercase">
                Enterprise CRM
              </span>
            </div>
          </Link>

          {/* Quick search button */}
          <button
            onClick={() => setCmdOpen(true)}
            className="hidden md:flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-900/60 px-3.5 py-1.5 text-xs text-slate-400 hover:border-slate-700 hover:text-slate-200 transition-all"
          >
            <Search className="h-3.5 w-3.5 text-slate-400" />
            <span>Search candidates, clients, bills...</span>
            <kbd className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-400 border border-slate-700">
              Ctrl K
            </kbd>
          </button>
        </div>

        {/* Right: Actions, Notifications & Profile */}
        <div className="flex items-center gap-3">
          {/* Quick 90-Day Automation Trigger */}
          <Button
            variant="outline"
            size="sm"
            onClick={handleRunMilestones}
            isLoading={isRefreshing}
            className="hidden sm:inline-flex text-xs text-slate-300 hover:text-blue-400 border-slate-800"
            title="Recalculate 90-day candidate milestones"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Sync Milestones</span>
          </Button>

          {/* Add Candidate Shortcut */}
          <Link href="/candidates/add">
            <Button size="sm" className="hidden sm:inline-flex shadow-blue-500/20">
              <Plus className="h-4 w-4" />
              <span>Add Candidate</span>
            </Button>
          </Link>

          {/* Notifications Bell */}
          <Link href="/notifications" className="relative rounded-xl p-2 text-slate-400 hover:bg-slate-900 hover:text-slate-100 transition-colors">
            <Bell className="h-5 w-5" />
            {unreadCount > 0 && (
              <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm shadow-rose-500/50 animate-pulse">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
          </Link>

          {/* User Menu Dropdown */}
          <div className="relative">
            <button
              onClick={() => setUserDropdownOpen(!userDropdownOpen)}
              className="flex items-center gap-2.5 rounded-xl border border-slate-800 bg-slate-900/80 p-1.5 pr-3 text-left hover:border-slate-700 transition-all"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-600/30 text-blue-300 font-bold text-xs border border-blue-500/30">
                {user?.fullName ? user.fullName[0].toUpperCase() : "U"}
              </div>
              <div className="hidden md:flex flex-col">
                <span className="text-xs font-semibold text-slate-200 leading-tight">
                  {user?.fullName || "Recruiter"}
                </span>
                <span className="text-[10px] text-slate-400 capitalize">
                  {user?.role || "Staff"}
                </span>
              </div>
            </button>

            {userDropdownOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setUserDropdownOpen(false)}
                />
                <div className="absolute right-0 mt-2 z-50 w-52 rounded-xl border border-slate-800 bg-slate-900 p-1.5 shadow-2xl animate-in zoom-in-95 duration-100">
                  <div className="px-3 py-2 border-b border-slate-800/80">
                    <p className="text-xs font-bold text-slate-200">{user?.fullName}</p>
                    <p className="text-[11px] text-slate-400">@{user?.username}</p>
                    <div className="mt-1.5">
                      <Badge variant={user?.role === "admin" ? "purple" : "default"}>
                        {user?.role?.toUpperCase()}
                      </Badge>
                    </div>
                  </div>

                  <div className="py-1">
                    <Link
                      href="/settings"
                      onClick={() => setUserDropdownOpen(false)}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
                    >
                      <Settings className="h-3.5 w-3.5 text-slate-400" />
                      Settings & Password
                    </Link>
                  </div>

                  <div className="border-t border-slate-800/80 pt-1">
                    <button
                      onClick={handleLogout}
                      className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-medium text-rose-400 hover:bg-rose-950/40 hover:text-rose-300 transition-colors"
                    >
                      <LogOut className="h-3.5 w-3.5" />
                      Sign Out
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <CommandPalette open={cmdOpen} onOpenChange={setCmdOpen} role={user?.role} />
    </>
  );
}

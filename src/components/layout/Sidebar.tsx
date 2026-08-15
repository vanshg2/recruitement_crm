"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  UserPlus,
  CircleDollarSign,
  Building2,
  Trophy,
  Bell,
  Settings,
  ChevronRight,
} from "lucide-react";
import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export interface SidebarProps {
  role?: string;
  unreadCount?: number;
}

export function Sidebar({ role = "admin", unreadCount = 0 }: SidebarProps) {
  const pathname = usePathname();

  const navigationItems = [
    { label: "Dashboard", href: "/", icon: LayoutDashboard, exact: true },
    { label: "Candidates Pipeline", href: "/candidates", icon: Users },
    { label: "Add Candidate", href: "/candidates/add", icon: UserPlus },
    { label: "Payments & Invoices", href: "/payments", icon: CircleDollarSign, adminOnly: true },
    { label: "Recruiter Leaderboard", href: "/recruiters", icon: Trophy },
    { label: "Client Companies", href: "/companies", icon: Building2 },
    { label: "Notifications", href: "/notifications", icon: Bell, badge: unreadCount },
    { label: "Settings", href: "/settings", icon: Settings },
  ];

  const visibleItems = navigationItems.filter(
    (item) => !item.adminOnly || role === "admin" || role === "manager"
  );

  return (
    <aside className="hidden lg:flex w-64 flex-col border-r border-slate-800 bg-slate-950/60 p-4 shrink-0">
      <div className="flex-1 space-y-1.5 py-2">
        <div className="px-3 pb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
          Main Menu
        </div>

        {visibleItems.map((item) => {
          const Icon = item.icon;
          const isActive = item.exact
            ? pathname === item.href
            : pathname.startsWith(item.href) && item.href !== "/";

          return (
            <Link
              key={item.href}
              href={item.href}
              className={twMerge(
                "group flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all duration-150",
                isActive
                  ? "bg-blue-600/15 text-blue-400 border border-blue-500/25 shadow-sm shadow-blue-500/5"
                  : "text-slate-400 hover:bg-slate-900/90 hover:text-slate-200"
              )}
            >
              <div className="flex items-center gap-3">
                <Icon
                  className={twMerge(
                    "h-4 w-4 transition-colors",
                    isActive ? "text-blue-400" : "text-slate-400 group-hover:text-slate-300"
                  )}
                />
                <span>{item.label}</span>
              </div>

              {item.badge && item.badge > 0 ? (
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white shadow-sm shadow-rose-500/40">
                  {item.badge}
                </span>
              ) : (
                isActive && <ChevronRight className="h-3.5 w-3.5 text-blue-400/60" />
              )}
            </Link>
          );
        })}
      </div>

      {/* 90-Day Automation Info Card */}
      <div className="rounded-xl border border-blue-900/40 bg-blue-950/30 p-3.5 text-xs text-blue-200">
        <div className="flex items-center gap-2 font-bold text-blue-400 mb-1">
          <span>⚡ 90-Day Engine</span>
        </div>
        <p className="text-[11px] text-blue-300/80 leading-relaxed">
          Candidates reaching 90 days are automatically flagged as payment eligible.
        </p>
      </div>
    </aside>
  );
}

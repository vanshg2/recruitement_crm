import React from "react";
import { Navbar } from "./Navbar";
import { Sidebar } from "./Sidebar";
import { RealtimeSync } from "./RealtimeSync";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";

export async function AppShell({ children }: { children: React.ReactNode }) {
  const session = await getSession();

  let unreadCount = 0;
  if (session) {
    unreadCount = await db.notification.count({
      where: { userId: session.id, isRead: false },
    });
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-950 text-slate-100">
      <RealtimeSync />
      <Navbar user={session} unreadCount={unreadCount} />
      <div className="flex flex-1">
        {session && <Sidebar role={session.role} unreadCount={unreadCount} />}
        <main className="flex-1 overflow-x-hidden p-6 md:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

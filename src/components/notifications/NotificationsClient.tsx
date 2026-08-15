"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CheckCircle2,
  Trash2,
  Clock,
  AlertTriangle,
  Calendar,
  CircleDollarSign,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { toast } from "sonner";

export interface NotificationItem {
  id: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  candidateId?: number | null;
}

const TYPE_ICONS: Record<string, React.ReactNode> = {
  "30_days": <Calendar className="h-4 w-4 text-blue-400" />,
  "60_days": <Clock className="h-4 w-4 text-purple-400" />,
  "90_days": <Sparkles className="h-4 w-4 text-amber-400" />,
  payment_due: <CircleDollarSign className="h-4 w-4 text-emerald-400" />,
  payment_overdue: <AlertTriangle className="h-4 w-4 text-rose-400" />,
  general: <Bell className="h-4 w-4 text-slate-400" />,
};

const TYPE_BADGES: Record<string, any> = {
  "30_days": "default",
  "60_days": "purple",
  "90_days": "warning",
  payment_due: "success",
  payment_overdue: "danger",
  general: "secondary",
};

export function NotificationsClient({
  notifications: initialNotifications,
}: {
  notifications: NotificationItem[];
}) {
  const router = useRouter();
  const [notifications, setNotifications] = useState(initialNotifications);
  const [filterUnread, setFilterUnread] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const readCount = notifications.filter((n) => n.isRead).length;

  const displayed = notifications.filter((n) => !filterUnread || !n.isRead);

  const handleMarkAllRead = async () => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ markAll: true }),
      });
      if (res.ok) {
        setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
        toast.success("All notifications marked as read");
        router.refresh();
      }
    } catch {
      toast.error("Failed to mark all as read");
    }
  };

  const handleDeleteRead = async () => {
    try {
      const res = await fetch("/api/notifications?deleteRead=true", {
        method: "DELETE",
      });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => !n.isRead));
        toast.success("Read notifications deleted");
        router.refresh();
      }
    } catch {
      toast.error("Failed to delete read notifications");
    }
  };

  const handleMarkSingleRead = async (id: number) => {
    try {
      const res = await fetch("/api/notifications", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
        );
      }
    } catch {
      toast.error("Error updating notification");
    }
  };

  const handleDeleteSingle = async (id: number) => {
    try {
      const res = await fetch(`/api/notifications?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setNotifications((prev) => prev.filter((n) => n.id !== id));
        toast.success("Notification deleted");
      }
    } catch {
      toast.error("Failed to delete notification");
    }
  };

  const handleRunMilestones = async () => {
    setIsSyncing(true);
    try {
      const res = await fetch("/api/milestones/run", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message || "Milestone check completed!");
        router.refresh();
      }
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Milestone Notifications
            </h1>
            {unreadCount > 0 && <Badge variant="warning">{unreadCount} Unread</Badge>}
          </div>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Real-time alerts for 30, 60, and 90-day retention milestones and payment follow-ups.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={handleRunMilestones}
          isLoading={isSyncing}
          className="border-slate-800 self-start sm:self-auto"
        >
          <RefreshCw className="h-3.5 w-3.5 text-blue-400" />
          <span>Sync Milestones Now</span>
        </Button>
      </div>

      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5 text-xs">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 text-slate-300 font-semibold cursor-pointer select-none">
            <input
              type="checkbox"
              checked={filterUnread}
              onChange={(e) => setFilterUnread(e.target.checked)}
              className="h-4 w-4 rounded border-slate-700 bg-slate-950 text-blue-600 focus:ring-blue-500"
            />
            <span>Unread Only</span>
          </label>
        </div>

        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <Button variant="secondary" size="sm" onClick={handleMarkAllRead}>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>Mark All as Read ({unreadCount})</span>
            </Button>
          )}

          {readCount > 0 && (
            <Button variant="outline" size="sm" onClick={handleDeleteRead}>
              <Trash2 className="h-3.5 w-3.5 text-rose-400" />
              <span>Delete Read ({readCount})</span>
            </Button>
          )}
        </div>
      </div>

      {/* Notification Cards List */}
      <div className="space-y-3">
        {displayed.length === 0 ? (
          <Card className="border-slate-800 bg-slate-900/60 p-12 text-center">
            <div className="text-3xl mb-2">🎉</div>
            <div className="font-bold text-sm text-slate-200">You are all caught up!</div>
            <p className="text-xs text-slate-400 mt-1">No notifications at the moment.</p>
          </Card>
        ) : (
          displayed.map((n) => {
            const Icon = TYPE_ICONS[n.type] || <Bell className="h-4 w-4" />;
            const badgeVariant = TYPE_BADGES[n.type] || "secondary";

            return (
              <div
                key={n.id}
                className={`flex items-start justify-between gap-4 rounded-2xl border p-4 transition-all ${
                  !n.isRead
                    ? "border-blue-500/40 bg-slate-900/90 shadow-md"
                    : "border-slate-800 bg-slate-950/60 opacity-70"
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div className="mt-0.5 rounded-xl border border-slate-800 bg-slate-900 p-2 shrink-0">
                    {Icon}
                  </div>

                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.isRead && (
                        <span className="h-2 w-2 rounded-full bg-blue-500 shrink-0 animate-pulse" />
                      )}
                      <span className="font-bold text-sm text-slate-100">{n.title}</span>
                      <Badge variant={badgeVariant}>{n.type.replace("_", " ").toUpperCase()}</Badge>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{n.message}</p>

                    <div className="text-[10px] text-slate-500">
                      {new Date(n.createdAt).toLocaleString("en-IN")}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  {!n.isRead && (
                    <button
                      onClick={() => handleMarkSingleRead(n.id)}
                      className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-emerald-400 transition-colors"
                      title="Mark as read"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteSingle(n.id)}
                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-rose-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

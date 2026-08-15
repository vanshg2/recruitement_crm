"use client";

import React, { useState } from "react";
import {
  Settings,
  Lock,
  User,
  ShieldCheck,
  Database,
  Cpu,
  RefreshCw,
  CheckCircle2,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/Card";
import { Input } from "../ui/Input";
import { Button } from "../ui/Button";
import { Badge } from "../ui/Badge";
import { toast } from "sonner";

export function SettingsClient({
  user,
}: {
  user: {
    id: number;
    username: string;
    fullName: string;
    email: string;
    role: string;
  };
}) {
  // Username Form
  const [usernamePassword, setUsernamePassword] = useState("");
  const [newUsername, setNewUsername] = useState("");
  const [isUpdatingUsername, setIsUpdatingUsername] = useState(false);

  // Password Form
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);

  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernamePassword || !newUsername) {
      toast.error("Please fill all username fields.");
      return;
    }

    setIsUpdatingUsername(true);
    try {
      const res = await fetch("/api/settings/username", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: usernamePassword,
          newUsername,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update username");
      } else {
        toast.success(data.message || "Username updated!");
        setUsernamePassword("");
        setNewUsername("");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setIsUpdatingUsername(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword || !newPassword || !confirmPassword) {
      toast.error("Please fill all password fields.");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match.");
      return;
    }

    if (newPassword.length < 6) {
      toast.error("Password must be at least 6 characters.");
      return;
    }

    setIsUpdatingPassword(true);
    try {
      const res = await fetch("/api/settings/password", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword,
          newPassword,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to update password");
      } else {
        toast.success(data.message || "Password updated successfully!");
        setCurrentPassword("");
        setNewPassword("");
        setConfirmPassword("");
      }
    } catch {
      toast.error("Network error");
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
          Account & System Settings
        </h1>
        <p className="text-xs md:text-sm text-slate-400 mt-1">
          Manage your credentials, system diagnostics, and 90-day automation configuration.
        </p>
      </div>

      {/* User Info Card */}
      <Card className="border-slate-800 bg-slate-900/80 p-5">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-600/20 border border-blue-500/30 text-blue-400 font-extrabold text-xl">
            {user.fullName[0].toUpperCase()}
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-lg text-white">{user.fullName}</span>
              <Badge variant={user.role === "admin" ? "purple" : "default"}>
                {user.role.toUpperCase()}
              </Badge>
            </div>
            <div className="text-xs text-slate-400">
              Username: <span className="font-mono text-slate-200">@{user.username}</span> &bull; Email:{" "}
              <span className="text-slate-200">{user.email}</span>
            </div>
          </div>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Change Username */}
        <Card className="border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-3 border-b border-slate-800/80">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <User className="h-4 w-4 text-blue-400" />
              Change Username
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleUpdateUsername} className="space-y-3.5">
              <Input
                label="Current Password *"
                type="password"
                placeholder="••••••••"
                value={usernamePassword}
                onChange={(e) => setUsernamePassword(e.target.value)}
                required
              />

              <Input
                label="New Username *"
                placeholder="e.g. vansh_admin"
                value={newUsername}
                onChange={(e) => setNewUsername(e.target.value)}
                required
              />

              <Button type="submit" size="sm" isLoading={isUpdatingUsername} className="w-full">
                Update Username
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Change Password */}
        <Card className="border-slate-800 bg-slate-900/60">
          <CardHeader className="pb-3 border-b border-slate-800/80">
            <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
              <Lock className="h-4 w-4 text-purple-400" />
              Change Password
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-4">
            <form onSubmit={handleUpdatePassword} className="space-y-3.5">
              <Input
                label="Current Password *"
                type="password"
                placeholder="••••••••"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
              />

              <Input
                label="New Password *"
                type="password"
                placeholder="At least 6 characters"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
              />

              <Input
                label="Confirm New Password *"
                type="password"
                placeholder="Repeat new password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />

              <Button type="submit" size="sm" isLoading={isUpdatingPassword} className="w-full">
                Update Password
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* System Diagnostics Card */}
      <Card className="border-slate-800 bg-slate-900/60">
        <CardHeader className="pb-3 border-b border-slate-800/80">
          <CardTitle className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
            <Cpu className="h-4 w-4 text-emerald-400" />
            System Status & Engine Diagnostics
          </CardTitle>
        </CardHeader>
        <CardContent className="pt-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-slate-500 font-medium">Database Layer</div>
              <div className="font-bold text-emerald-400 flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                SQLite / Prisma Connected
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-slate-500 font-medium">90-Day Automation</div>
              <div className="font-bold text-blue-400 flex items-center gap-1.5">
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                Active (Hourly Tracker)
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-950/80 border border-slate-800 space-y-1">
              <div className="text-slate-500 font-medium">CRM Version</div>
              <div className="font-bold text-slate-200">v2.0 (Modern Rebuild)</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

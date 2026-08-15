"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles, Lock, User, ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

export default function LoginPage() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username || !password) {
      setError("Please enter both username and password.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid username or password");
      } else {
        router.push("/");
        router.refresh();
      }
    } catch {
      setError("An unexpected error occurred. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickDemo = (user: string, pass: string) => {
    setUsername(user);
    setPassword(pass);
    setError("");
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-12">
      {/* Background Glow effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[600px] rounded-full bg-blue-600/15 blur-[120px]" />
        <div className="absolute -bottom-40 left-1/3 h-[400px] w-[500px] rounded-full bg-indigo-600/10 blur-[120px]" />
      </div>

      <div className="relative z-10 w-full max-w-md space-y-6">
        {/* Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 shadow-xl shadow-blue-500/25">
            <Sparkles className="h-6 w-6 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-white">
            RecruitPro CRM
          </h1>
          <p className="text-xs text-slate-400">
            Sign in to manage recruitment pipeline & 90-day milestone collections
          </p>
        </div>

        {/* Login Card */}
        <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-6 shadow-2xl backdrop-blur-xl">
          {error && (
            <div className="mb-4 rounded-xl border border-rose-800/60 bg-rose-950/50 p-3 text-xs font-medium text-rose-300 animate-in fade-in">
              ⚠️ {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Username
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <User className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin or recruiter"
                  className="flex h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                Password
              </label>
              <div className="relative">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="flex h-10 w-full rounded-xl border border-slate-700 bg-slate-950 pl-10 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <Button
              type="submit"
              size="lg"
              className="w-full shadow-lg shadow-blue-600/25"
              isLoading={loading}
            >
              <span>Sign In to CRM</span>
              <ArrowRight className="h-4 w-4" />
            </Button>
          </form>

          {/* Demo Quick Logins */}
          <div className="mt-6 border-t border-slate-800 pt-5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 mb-3">
              <ShieldCheck className="h-4 w-4 text-blue-400" />
              <span>Quick Demo Logins</span>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleQuickDemo("admin", "admin@123")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-left text-xs hover:border-blue-500/50 hover:bg-slate-800 transition-all"
              >
                <div>
                  <div className="font-bold text-slate-200">Admin</div>
                  <div className="text-[10px] text-slate-400">admin@123</div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-purple-400" />
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemo("neha", "recruiter@123")}
                className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 p-2.5 text-left text-xs hover:border-blue-500/50 hover:bg-slate-800 transition-all"
              >
                <div>
                  <div className="font-bold text-slate-200">Recruiter</div>
                  <div className="text-[10px] text-slate-400">recruiter@123</div>
                </div>
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              </button>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-slate-400">
          RecruitPro 90-Day Placement Automation Engine &copy; 2026
        </div>
      </div>
    </div>
  );
}

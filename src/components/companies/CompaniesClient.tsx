"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Building2,
  Plus,
  Search,
  Phone,
  Mail,
  MapPin,
  Globe,
  Users,
  CircleDollarSign,
} from "lucide-react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { Button } from "../ui/Button";
import { Input, Textarea } from "../ui/Input";
import { Dialog } from "../ui/Dialog";
import { toast } from "sonner";

export interface CompanyStats {
  id: number;
  name: string;
  industry: string;
  contactPerson: string;
  contactEmail: string;
  contactPhone: string;
  address: string;
  website: string;
  total: number;
  joined: number;
  pendingRevenue: number;
  receivedRevenue: number;
}

export function CompaniesClient({
  companies,
  isAdmin = false,
}: {
  companies: CompanyStats[];
  isAdmin?: boolean;
}) {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [form, setForm] = useState({
    name: "",
    industry: "",
    contactPerson: "",
    contactPhone: "",
    contactEmail: "",
    address: "",
    website: "",
    paymentTermsDays: "90",
  });

  const filtered = companies.filter(
    (c) =>
      c.name.toLowerCase().includes(search.toLowerCase()) ||
      c.industry.toLowerCase().includes(search.toLowerCase()) ||
      c.contactPerson.toLowerCase().includes(search.toLowerCase())
  );

  const handleAddCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name) {
      toast.error("Company Name is required.");
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Failed to add company");
      } else {
        toast.success(`Company ${form.name} created!`);
        setModalOpen(false);
        setForm({
          name: "",
          industry: "",
          contactPerson: "",
          contactPhone: "",
          contactEmail: "",
          address: "",
          website: "",
          paymentTermsDays: "90",
        });
        router.refresh();
      }
    } catch {
      toast.error("Network error");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
            Client Companies
          </h1>
          <p className="text-xs md:text-sm text-slate-400 mt-1">
            Manage client portfolios, primary hiring SPOCs, and 90-day placement billing history.
          </p>
        </div>

        {isAdmin && (
          <div className="flex items-center gap-3">
            <Button size="sm" onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" />
              <span>Add Client Company</span>
            </Button>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="flex items-center gap-3 rounded-2xl border border-slate-800 bg-slate-900/70 p-3.5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by company name, industry, contact person..."
            className="h-9 w-full rounded-xl border border-slate-700 bg-slate-950 pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
        <Badge variant="default">{filtered.length} Companies</Badge>
      </div>

      {/* Companies Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((c) => (
          <Card
            key={c.id}
            className="border-slate-800 bg-slate-900/80 p-5 space-y-4 hover:border-slate-700 transition-all"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-extrabold text-base text-white">{c.name}</h3>
                <div className="text-xs text-blue-400 font-medium">{c.industry || "General Industry"}</div>
              </div>
              <Badge variant="outline">Client Partner</Badge>
            </div>

            {/* Contact Details */}
            <div className="space-y-1.5 text-xs text-slate-300">
              {c.contactPerson && (
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-slate-400">SPOC:</span>
                  <span>{c.contactPerson}</span>
                </div>
              )}
              {c.contactPhone && (
                <div className="flex items-center gap-2 text-slate-400">
                  <Phone className="h-3.5 w-3.5 text-slate-500" />
                  <span>{c.contactPhone}</span>
                </div>
              )}
              {c.contactEmail && (
                <div className="flex items-center gap-2 text-slate-400 truncate">
                  <Mail className="h-3.5 w-3.5 text-slate-500 shrink-0" />
                  <span className="truncate">{c.contactEmail}</span>
                </div>
              )}
            </div>

            {/* Metrics */}
            <div className={`grid ${isAdmin ? "grid-cols-2" : "grid-cols-1"} gap-2 pt-3 border-t border-slate-800/80 rounded-xl bg-slate-950/60 p-3 text-xs`}>
              <div>
                <div className="text-slate-500">Candidate Placements</div>
                <div className="text-sm font-bold text-slate-200 mt-0.5">
                  {c.total} <span className="text-[10px] text-emerald-400 font-normal">({c.joined} working)</span>
                </div>
              </div>
              {isAdmin && (
                <div>
                  <div className="text-slate-500">Collected Revenue</div>
                  <div className="text-sm font-bold text-emerald-400 mt-0.5">
                    ₹{c.receivedRevenue.toLocaleString("en-IN")}
                  </div>
                </div>
              )}
            </div>
          </Card>
        ))}
      </div>

      {/* Add Company Dialog */}
      <Dialog
        open={modalOpen}
        onOpenChange={setModalOpen}
        title="Add Client Company"
        description="Register a new hiring client company into the CRM directory."
      >
        <form onSubmit={handleAddCompany} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Company Name *"
              placeholder="e.g. TechCorp Solutions"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <Input
              label="Industry / Domain"
              placeholder="e.g. IT & Software Services"
              value={form.industry}
              onChange={(e) => setForm({ ...form, industry: e.target.value })}
            />
            <Input
              label="Primary Contact Person (SPOC)"
              placeholder="e.g. Rahul Sharma"
              value={form.contactPerson}
              onChange={(e) => setForm({ ...form, contactPerson: e.target.value })}
            />
            <Input
              label="Contact Phone"
              placeholder="9876543210"
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
            />
            <Input
              label="Contact Email"
              type="email"
              placeholder="hr@techcorp.com"
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
            />
            <Input
              label="Website URL"
              placeholder="https://techcorp.com"
              value={form.website}
              onChange={(e) => setForm({ ...form, website: e.target.value })}
            />
          </div>

          <Textarea
            label="Full Billing Address"
            placeholder="Office tower, street, city, state, pincode..."
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
          />

          <div className="flex justify-end gap-2 pt-4 border-t border-slate-800">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={isSubmitting}>
              Save Company Profile
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}

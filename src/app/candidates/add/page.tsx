import React from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { AppShell } from "@/components/layout/AppShell";
import { AddCandidateClient } from "@/components/candidates/AddCandidateClient";

export default async function AddCandidatePage() {
  const session = await getSession();
  if (!session) {
    redirect("/login");
  }

  const isAdmin = session.role === "admin" || session.role === "manager";

  const companies = await db.company.findMany({
    where: { isActive: true },
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  const recruitersRaw = await db.recruiter.findMany({
    where: { isActive: true },
    include: { user: true },
  });

  const recruiters = recruitersRaw.map((r) => ({
    id: r.id,
    name: r.user.fullName,
  }));

  return (
    <AppShell>
      <AddCandidateClient
        companies={companies}
        recruiters={recruiters}
        userRecruiterId={session.recruiterId}
        isAdmin={isAdmin}
      />
    </AppShell>
  );
}

import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { notifyCrmUpdate } from "@/lib/events";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, industry, contactPerson, contactPhone, contactEmail, address, website, paymentTermsDays } =
      await req.json();

    if (!name) {
      return NextResponse.json({ error: "Company name is required." }, { status: 400 });
    }

    const existing = await db.company.findUnique({
      where: { name: name.trim() },
    });

    if (existing) {
      return NextResponse.json({ error: "Company name already exists." }, { status: 400 });
    }

    const company = await db.company.create({
      data: {
        name: name.trim(),
        industry: industry?.trim() || null,
        contactPerson: contactPerson?.trim() || null,
        contactPhone: contactPhone?.trim() || null,
        contactEmail: contactEmail?.trim() || null,
        address: address?.trim() || null,
        website: website?.trim() || null,
        paymentTermsDays: parseInt(paymentTermsDays) || 90,
      },
    });

    notifyCrmUpdate("COMPANY_CREATED", { id: company.id, name: company.name });

    return NextResponse.json({ success: true, company });
  } catch (error) {
    console.error("Add Company Error:", error);
    return NextResponse.json({ error: "Failed to add company" }, { status: 500 });
  }
}

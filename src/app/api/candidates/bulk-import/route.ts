import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { normalizeCandidateStatus, cleanPhone, parseFlexibleDate } from "@/lib/fuzzy";
import { notifyCrmUpdate } from "@/lib/events";

export async function POST(req: Request) {
  try {
    const session = await getSession();
    if (!session) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { rows, defaultCompanyId, defaultRecruiterId } = await req.json();

    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ error: "No candidate rows provided" }, { status: 400 });
    }

    let successCount = 0;
    let failedCount = 0;
    const errors: string[] = [];

    // Cache existing companies & recruiters by name
    const companies = await db.company.findMany();
    const companyMap = new Map<string, number>();
    companies.forEach((c) => companyMap.set(c.name.toLowerCase().trim(), c.id));

    const recruiters = await db.recruiter.findMany({ include: { user: true } });
    const recruiterMap = new Map<string, number>();
    recruiters.forEach((r) => recruiterMap.set(r.user.fullName.toLowerCase().trim(), r.id));

    let currentCount = await db.candidate.count();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const name = String(row.name || "").trim();
      const rawPhone = row.phone || row.Number || row["Number "] || row.contact || row.mobile || "";
      const phone = cleanPhone(rawPhone);

      if (!name) {
        errors.push(`Row ${i + 1}: Candidate Name is required.`);
        failedCount++;
        continue;
      }

      // If phone is missing or empty, assign a placeholder rather than dropping valid candidate data
      const finalPhone = phone || `NA-${Date.now().toString().slice(-6)}-${i + 1}`;

      currentCount++;
      const candidateId = `CND${String(currentCount + 1000).padStart(5, "0")}`;

      // Resolve Company
      let companyId: number | null = defaultCompanyId ? parseInt(defaultCompanyId) : null;
      if (row.company) {
        const cName = String(row.company).trim().toLowerCase();
        if (companyMap.has(cName)) {
          companyId = companyMap.get(cName)!;
        } else {
          // Auto-create company if new
          const newComp = await db.company.create({
            data: { name: String(row.company).trim() },
          });
          companyMap.set(cName, newComp.id);
          companyId = newComp.id;
        }
      }

      // Resolve Recruiter
      let recruiterId: number | null = defaultRecruiterId ? parseInt(defaultRecruiterId) : null;
      if (row.recruiterName) {
        const rName = String(row.recruiterName).trim().toLowerCase();
        if (recruiterMap.has(rName)) {
          recruiterId = recruiterMap.get(rName)!;
        } else {
          // Auto-create recruiter profile if missing
          const cleanRecName = String(row.recruiterName).trim();
          if (cleanRecName) {
            const count = (await db.recruiter.count()) + 1;
            const cleanUsername =
              cleanRecName.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + count;
            const newUser = await db.user.create({
              data: {
                username: cleanUsername,
                email: `${cleanUsername}@crm.local`,
                passwordHash: "$2a$10$e8wVf0fF5d/D55rM8p0q9u1l4wX8B3C4d5E6f7g8h9i0j1k2l3m4",
                fullName: cleanRecName,
                role: "recruiter",
                recruiterProfile: {
                  create: {
                    employeeId: `REC${String(count).padStart(3, "0")}`,
                    department: "Recruitment",
                    joiningDate: new Date(),
                  },
                },
              },
              include: { recruiterProfile: true },
            });
            if (newUser.recruiterProfile) {
              recruiterMap.set(rName, newUser.recruiterProfile.id);
              recruiterId = newUser.recruiterProfile.id;
            }
          }
        }
      }

      const status = normalizeCandidateStatus(row.status || "Selected");
      const ctc = parseFloat(row.ctc) || 0;
      const paymentAmount =
        parseFloat(row.paymentAmount) || (ctc > 0 ? Math.round(ctc * 0.0833) : 0);

      // Dates parsing
      const joiningDate = parseFlexibleDate(row.joiningDate);
      const selectionDate = parseFlexibleDate(row.selectionDate);

      // Check 90 days retention if joiningDate present
      let is90DayEligible = false;
      let daysCompleted = 0;
      let computedStatus = status;

      if (joiningDate) {
        const today = new Date();
        const diffTime = today.getTime() - joiningDate.getTime();
        daysCompleted = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));

        if (status !== "Drop" && status !== "Payment Received") {
          if (daysCompleted >= 90) {
            is90DayEligible = true;
            computedStatus = "Completed 90 Days";
          } else if (daysCompleted >= 60) {
            computedStatus = "Completed 60 Days";
          } else if (daysCompleted >= 30) {
            computedStatus = "Completed 30 Days";
          } else {
            computedStatus = "Joined";
          }
        }
      }

      try {
        const cand = await db.candidate.create({
          data: {
            candidateId,
            name,
            phone: finalPhone,
            alternatePhone: row.alternatePhone ? String(row.alternatePhone) : null,
            email: row.email ? String(row.email) : null,
            designation: row.designation ? String(row.designation) : null,
            companyId,
            recruiterId,
            ctc,
            status: computedStatus,
            joiningDate,
            selectionDate,
            daysCompleted,
            is90DayEligible,
            paymentAmount,
            notes: row.notes ? String(row.notes) : "Imported from Excel spreadsheet",
          },
        });

        await db.candidateTimeline.create({
          data: {
            candidateId: cand.id,
            eventType: "CREATED",
            title: "Bulk Imported",
            description: `Imported via smart spreadsheet importer by ${session.fullName}`,
            performedBy: session.fullName,
          },
        });

        successCount++;
      } catch (err: any) {
        errors.push(`Row ${i + 1} (${name}): ${err.message}`);
        failedCount++;
      }
    }

    if (successCount > 0) {
      notifyCrmUpdate("BULK_IMPORT_COMPLETED", { successCount });
    }

    return NextResponse.json({
      success: true,
      successCount,
      failedCount,
      errors,
    });
  } catch (error) {
    console.error("Bulk Import API Error:", error);
    return NextResponse.json({ error: "Failed to process bulk import" }, { status: 500 });
  }
}

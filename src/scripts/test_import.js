const XLSX = require("xlsx");
const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();

function cleanPhone(val) {
  if (val === null || val === undefined) return "";
  let s = String(val).replace(/[\s\-\(\)\+\.]/g, "").trim();
  if (s.endsWith(".0")) s = s.slice(0, -2);
  if (s.startsWith("91") && s.length === 12) s = s.slice(2);
  return s;
}

function parseFlexibleDate(val) {
  if (!val) return null;
  if (val instanceof Date && !isNaN(val.getTime())) return val;
  if (typeof val === "number" && val > 20000 && val < 60000) {
    const excelEpoch = new Date(Date.UTC(1899, 11, 30));
    return new Date(excelEpoch.getTime() + val * 86400000);
  }
  let s = String(val).trim().replace(/(\d+)(st|nd|rd|th)/gi, "$1");
  let d = new Date(s);
  if (!isNaN(d.getTime())) return d;
  const parts = s.split(/[\/\-\.\s]+/);
  if (parts.length === 3) {
    const d1 = new Date(`${parts[2]}-${parts[1]}-${parts[0]}`);
    if (!isNaN(d1.getTime())) return d1;
  }
  return null;
}

function normalizeStatus(raw) {
  if (!raw) return "Selected";
  const s = String(raw).trim().toLowerCase();
  if (s.includes("drop") || s.includes("reject") || s.includes("no show")) return "Drop";
  if (s.includes("paid")) return "Payment Received";
  if (s.includes("join") || s.includes("working") || s.includes("active")) return "Joined";
  return "Selected";
}

async function importSpreadsheet(filepath) {
  console.log(`\nImporting ${filepath}...`);
  const wb = XLSX.readFile(filepath);
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rawData = XLSX.utils.sheet_to_json(ws);

  const companies = await prisma.company.findMany();
  const companyMap = new Map();
  companies.forEach((c) => companyMap.set(c.name.toLowerCase().trim(), c.id));

  const recruiters = await prisma.recruiter.findMany({ include: { user: true } });
  const recruiterMap = new Map();
  recruiters.forEach((r) => recruiterMap.set(r.user.fullName.toLowerCase().trim(), r.id));

  let currentCount = await prisma.candidate.count();
  let imported = 0;
  let skipped = 0;

  for (let i = 0; i < rawData.length; i++) {
    const row = rawData[i];
    const cleanRow = {};
    for (const [k, v] of Object.entries(row)) {
      const tk = String(k || "").trim();
      if (tk && !tk.startsWith("__EMPTY")) cleanRow[tk] = typeof v === "string" ? v.trim() : v;
    }

    const name = cleanRow["Name"] || cleanRow["Candidate Name"] || cleanRow["Candidate"] || "";
    const rawPhone = cleanRow["Number"] || cleanRow["Phone Number"] || cleanRow["Contact"] || cleanRow["Mobile"] || "";
    const phone = cleanPhone(rawPhone) || `NA-${Date.now().toString().slice(-6)}-${i + 1}`;

    if (!name) {
      skipped++;
      continue;
    }

    // Resolve Company
    let companyId = null;
    const rawComp = cleanRow["Company"] || cleanRow["Client"] || "";
    if (rawComp) {
      const cKey = String(rawComp).trim().toLowerCase();
      if (companyMap.has(cKey)) {
        companyId = companyMap.get(cKey);
      } else {
        const newComp = await prisma.company.create({ data: { name: String(rawComp).trim() } });
        companyMap.set(cKey, newComp.id);
        companyId = newComp.id;
      }
    }

    // Resolve Recruiter
    let recruiterId = null;
    const rawRec = cleanRow["Recruiter"] || cleanRow["Recruiter Name"] || "";
    if (rawRec) {
      const rKey = String(rawRec).trim().toLowerCase();
      if (recruiterMap.has(rKey)) {
        recruiterId = recruiterMap.get(rKey);
      } else {
        const cleanRecName = String(rawRec).trim();
        const count = (await prisma.recruiter.count()) + 1;
        const cleanUsername = cleanRecName.toLowerCase().replace(/[^a-z0-9]/g, "") + "_" + count;
        const newUser = await prisma.user.create({
          data: {
            username: cleanUsername,
            email: `${cleanUsername}@crm.local`,
            passwordHash: "$2a$10$demoHashPlaceholder",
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
          recruiterMap.set(rKey, newUser.recruiterProfile.id);
          recruiterId = newUser.recruiterProfile.id;
        }
      }
    }

    const status = normalizeStatus(cleanRow["Status"]);
    const selectionDate = parseFlexibleDate(cleanRow["Date of Selection"] || cleanRow["Selection Date"]);
    const joiningDate = parseFlexibleDate(cleanRow["Joining Date"] || cleanRow["Joining Month"] || cleanRow["DOJ"]);

    let daysCompleted = 0;
    let is90DayEligible = false;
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

    currentCount++;
    const candidateId = `CND${String(currentCount + 1000).padStart(5, "0")}`;

    await prisma.candidate.create({
      data: {
        candidateId,
        name: String(name).trim(),
        phone,
        designation: cleanRow["Designation"] || cleanRow["Process"] || cleanRow["Role"] || "Direct Placement",
        companyId,
        recruiterId,
        status: computedStatus,
        selectionDate,
        joiningDate,
        daysCompleted,
        is90DayEligible,
        paymentAmount: 50000,
        notes: cleanRow["Sheet"] ? `Imported from ${cleanRow["Sheet"]}` : "Imported from Selection Data",
      },
    });

    imported++;
  }

  console.log(`✅ ${filepath} Import Results: ${imported} imported, ${skipped} skipped.`);
}

(async () => {
  try {
    await importSpreadsheet("Selection_data_2026.xlsx");
    await importSpreadsheet("Selection_data.xlsx");
  } catch (err) {
    console.error("Import Error:", err);
  } finally {
    await prisma.$disconnect();
  }
})();

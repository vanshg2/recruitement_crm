import { db } from "./db";
import { hashPassword } from "./auth";

export async function seedDatabaseIfEmpty() {
  const userCount = await db.user.count();
  if (userCount > 0) return;

  console.log("Seeding database with default accounts and sample data...");

  // 1. Admin User
  const adminHash = await hashPassword("admin@123");
  const admin = await db.user.create({
    data: {
      username: "admin",
      email: "admin@recruitpro.com",
      passwordHash: adminHash,
      fullName: "System Administrator",
      role: "admin",
      phone: "9876543210",
      isActive: true,
    },
  });

  // 2. Recruiter Users
  const recruiterHash = await hashPassword("recruiter@123");

  const nehaUser = await db.user.create({
    data: {
      username: "neha",
      email: "neha.sharma@recruitpro.com",
      passwordHash: recruiterHash,
      fullName: "Neha Sharma",
      role: "recruiter",
      phone: "9811223344",
      isActive: true,
    },
  });

  const amitUser = await db.user.create({
    data: {
      username: "amit",
      email: "amit.kumar@recruitpro.com",
      passwordHash: recruiterHash,
      fullName: "Amit Kumar",
      role: "recruiter",
      phone: "9822334455",
      isActive: true,
    },
  });

  const poojaUser = await db.user.create({
    data: {
      username: "pooja",
      email: "pooja.verma@recruitpro.com",
      passwordHash: recruiterHash,
      fullName: "Pooja Verma",
      role: "recruiter",
      phone: "9833445566",
      isActive: true,
    },
  });

  // Create recruiter profiles
  const nehaRec = await db.recruiter.create({
    data: {
      userId: nehaUser.id,
      employeeId: "REC001",
      department: "IT & Engineering",
      specialization: "Full Stack / Cloud / AI",
      targetMonthly: 10,
      joiningDate: new Date("2024-01-15"),
    },
  });

  const amitRec = await db.recruiter.create({
    data: {
      userId: amitUser.id,
      employeeId: "REC002",
      department: "Banking & Financial Services",
      specialization: "Fintech / Wealth / Risk",
      targetMonthly: 8,
      joiningDate: new Date("2024-02-01"),
    },
  });

  const poojaRec = await db.recruiter.create({
    data: {
      userId: poojaUser.id,
      employeeId: "REC003",
      department: "Healthcare & Operations",
      specialization: "Clinical / Medical / BPO",
      targetMonthly: 12,
      joiningDate: new Date("2024-03-10"),
    },
  });

  // 3. Client Companies
  const techCorp = await db.company.create({
    data: {
      name: "TechCorp Solutions",
      industry: "IT & Software Services",
      contactPerson: "Rahul Sharma",
      contactPhone: "9876543210",
      contactEmail: "rahul@techcorpsolutions.com",
      address: "DLF Cyber City, Tower B, Phase 2, Gurugram, Haryana - 122002",
      website: "https://techcorpsolutions.com",
      paymentTermsDays: 90,
    },
  });

  const finServ = await db.company.create({
    data: {
      name: "FinServ India Capital",
      industry: "Banking & Financial Services",
      contactPerson: "Priya Mehta",
      contactPhone: "9876543211",
      contactEmail: "priya.mehta@finservindia.com",
      address: "One BKC, Bandra Kurla Complex, Mumbai, Maharashtra - 400051",
      website: "https://finservindia.com",
      paymentTermsDays: 90,
    },
  });

  const mediCare = await db.company.create({
    data: {
      name: "MediCare Super Specialty",
      industry: "Healthcare & Life Sciences",
      contactPerson: "Dr. Suresh Kumar",
      contactPhone: "9876543212",
      contactEmail: "suresh.kumar@medicarehospitals.com",
      address: "Sector 44, Institutional Area, Gurugram, Haryana - 122003",
      website: "https://medicarehospitals.com",
      paymentTermsDays: 90,
    },
  });

  const cloudNova = await db.company.create({
    data: {
      name: "CloudNova Technologies",
      industry: "SaaS / Cloud Infrastructure",
      contactPerson: "Vikram Malhotra",
      contactPhone: "9876543213",
      contactEmail: "vikram@cloudnova.io",
      address: "Indiranagar 100ft Road, Bangalore, Karnataka - 560038",
      website: "https://cloudnova.io",
      paymentTermsDays: 90,
    },
  });

  // 4. Sample Candidates across the entire pipeline
  const now = new Date();

  // Helper to create dates offset by days
  const daysAgo = (d: number) => {
    const date = new Date(now);
    date.setDate(date.getDate() - d);
    return date;
  };

  const sampleCandidates = [
    // 90+ Days Complete -> Payment Eligible (High Priority Billing)
    {
      candidateId: "CND01001",
      name: "Aakash Verma",
      phone: "9812345670",
      email: "aakash.v@gmail.com",
      companyId: techCorp.id,
      recruiterId: nehaRec.id,
      designation: "Senior React Developer",
      ctc: 1800000,
      selectionDate: daysAgo(105),
      joiningDate: daysAgo(95),
      status: "Completed 90 Days",
      paymentStatus: "Pending",
      paymentAmount: 90000,
      daysCompleted: 95,
      is90DayEligible: true,
      notes: "Completed 90 days with excellent feedback. Followed up on invoice.",
    },
    {
      candidateId: "CND01002",
      name: "Sneha Reddy",
      phone: "9812345671",
      email: "sneha.reddy@gmail.com",
      companyId: finServ.id,
      recruiterId: amitRec.id,
      designation: "Risk Analyst Lead",
      ctc: 1500000,
      selectionDate: daysAgo(100),
      joiningDate: daysAgo(92),
      status: "Completed 90 Days",
      paymentStatus: "Pending",
      paymentAmount: 75000,
      daysCompleted: 92,
      is90DayEligible: true,
      notes: "90-day milestone reached. Waiting for accounts clearance.",
    },
    // Completed 60 Days (Approaching 90 days soon)
    {
      candidateId: "CND01003",
      name: "Rohan Kulkarni",
      phone: "9812345672",
      email: "rohan.k@outlook.com",
      companyId: cloudNova.id,
      recruiterId: nehaRec.id,
      designation: "DevOps Engineer",
      ctc: 2100000,
      selectionDate: daysAgo(75),
      joiningDate: daysAgo(68),
      status: "Completed 60 Days",
      paymentStatus: "Pending",
      paymentAmount: 105000,
      daysCompleted: 68,
      is90DayEligible: false,
      notes: "60 days milestone achieved. Check in scheduled next week.",
    },
    // Completed 30 Days
    {
      candidateId: "CND01004",
      name: "Ananya Iyer",
      phone: "9812345673",
      email: "ananya.iyer@gmail.com",
      companyId: mediCare.id,
      recruiterId: poojaRec.id,
      designation: "Operations Manager",
      ctc: 1200000,
      selectionDate: daysAgo(45),
      joiningDate: daysAgo(35),
      status: "Completed 30 Days",
      paymentStatus: "Pending",
      paymentAmount: 60000,
      daysCompleted: 35,
      is90DayEligible: false,
      notes: "Smooth onboarding, completed first month.",
    },
    // Recently Joined (<30 Days)
    {
      candidateId: "CND01005",
      name: "Varun Nair",
      phone: "9812345674",
      email: "varun.nair@gmail.com",
      companyId: techCorp.id,
      recruiterId: nehaRec.id,
      designation: "Node.js Backend Engineer",
      ctc: 1400000,
      selectionDate: daysAgo(20),
      joiningDate: daysAgo(12),
      status: "Joined",
      paymentStatus: "Pending",
      paymentAmount: 70000,
      daysCompleted: 12,
      is90DayEligible: false,
      notes: "Joined on schedule, documents verified.",
    },
    // Selected / Offer Accepted (Yet to Join)
    {
      candidateId: "CND01006",
      name: "Deepika Sen",
      phone: "9812345675",
      email: "deepika.sen@gmail.com",
      companyId: finServ.id,
      recruiterId: amitRec.id,
      designation: "Senior Financial Planner",
      ctc: 1600000,
      selectionDate: daysAgo(5),
      expectedJoiningDate: daysAgo(-10),
      status: "Selected",
      paymentStatus: "Pending",
      paymentAmount: 80000,
      daysCompleted: 0,
      is90DayEligible: false,
      notes: "Offer accepted. Serving 15 days notice period.",
    },
    // Interview Scheduled
    {
      candidateId: "CND01007",
      name: "Karan Johar",
      phone: "9812345676",
      email: "karan.johar@gmail.com",
      companyId: cloudNova.id,
      recruiterId: nehaRec.id,
      designation: "Frontend Tech Lead",
      ctc: 2400000,
      selectionDate: daysAgo(2),
      status: "Interview Scheduled",
      paymentStatus: "Pending",
      paymentAmount: 120000,
      daysCompleted: 0,
      is90DayEligible: false,
      notes: "Final round interview scheduled for tomorrow.",
    },
    // Payment Received (Revenue Realized)
    {
      candidateId: "CND01008",
      name: "Manish Gupta",
      phone: "9812345677",
      email: "manish.g@gmail.com",
      companyId: techCorp.id,
      recruiterId: nehaRec.id,
      designation: "Cloud Architect",
      ctc: 2800000,
      selectionDate: daysAgo(140),
      joiningDate: daysAgo(120),
      status: "Payment Received",
      paymentStatus: "Received",
      paymentAmount: 140000,
      paymentReceivedDate: daysAgo(10),
      invoiceNumber: "BW/2026-001",
      invoiceDate: daysAgo(25),
      daysCompleted: 120,
      is90DayEligible: true,
      notes: "Payment received in full via NEFT. Transaction verified.",
    },
    // Drop / No Show
    {
      candidateId: "CND01009",
      name: "Rajesh Patel",
      phone: "9812345678",
      email: "rajesh.patel@gmail.com",
      companyId: mediCare.id,
      recruiterId: poojaRec.id,
      designation: "BioMedical Technician",
      ctc: 650000,
      selectionDate: daysAgo(60),
      joiningDate: daysAgo(45),
      status: "Drop",
      paymentStatus: "Pending",
      paymentAmount: 0,
      daysCompleted: 15,
      is90DayEligible: false,
      dropReason: "Candidate relocated due to family emergencies on day 15.",
      notes: "Replacement candidate sourced.",
    },
  ];

  for (const cData of sampleCandidates) {
    const candidate = await db.candidate.create({
      data: cData,
    });

    // Timeline event
    await db.candidateTimeline.create({
      data: {
        candidateId: candidate.id,
        eventType: "CREATED",
        title: "Candidate Profile Created",
        description: `Candidate registered into the system for ${cData.designation}`,
        performedBy: "System Seeder",
      },
    });

    // Notification if 90 days eligible
    if (cData.is90DayEligible && cData.paymentStatus === "Pending") {
      await db.notification.create({
        data: {
          userId: admin.id,
          candidateId: candidate.id,
          type: "90_days",
          title: `🎯 90 Days Complete: ${candidate.name}`,
          message: `${candidate.name} has completed 90 days at the company. Placement fee of ₹${cData.paymentAmount.toLocaleString("en-IN")} is ready for invoicing!`,
        },
      });
    }
  }

  console.log("Database seeded successfully with realistic data!");
}

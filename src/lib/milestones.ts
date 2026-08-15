import { db } from "./db";

/**
 * 90-Day Automation Engine
 * Computes elapsed days since candidate joining_date,
 * updates milestone statuses (30d, 60d, 90d),
 * sets is90DayEligible, and escalates overdue payments (105d+).
 */
export async function runDayTrackingAutomation(): Promise<{
  updatedMilestones: number;
  markedOverdue: number;
}> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  let updatedMilestones = 0;
  let markedOverdue = 0;

  // 1. Fetch joined candidates with joiningDate <= today and status not Drop or Payment Received
  const joinedCandidates = await db.candidate.findMany({
    where: {
      joiningDate: {
        not: null,
        lte: today,
      },
      status: {
        notIn: ["Drop", "Payment Received"],
      },
    },
    include: {
      company: true,
    },
  });

  const admins = await db.user.findMany({
    where: { role: { in: ["admin", "manager"] }, isActive: true },
  });

  for (const candidate of joinedCandidates) {
    if (!candidate.joiningDate) continue;

    const jDate = new Date(candidate.joiningDate);
    jDate.setHours(0, 0, 0, 0);

    const diffTime = today.getTime() - jDate.getTime();
    const days = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    let newStatus = candidate.status;
    let newEligible = candidate.is90DayEligible;
    let notifTitle = "";
    let notifMsg = "";
    let notifType = "general";

    if (
      days >= 90 &&
      !["Completed 90 Days", "Payment Pending", "Payment Received"].includes(
        candidate.status
      )
    ) {
      newStatus = "Completed 90 Days";
      newEligible = true;
      notifType = "90_days";
      notifTitle = `🎯 90 Days Complete: ${candidate.name}`;
      notifMsg = `${candidate.name} has completed 90 days at ${candidate.company?.name || "the company"}. Initiate payment follow-up!`;
    } else if (days >= 60 && candidate.status === "Completed 30 Days") {
      newStatus = "Completed 60 Days";
      notifType = "60_days";
      notifTitle = `⏱ 60 Days: ${candidate.name}`;
      notifMsg = `${candidate.name} has completed 60 days. 30 days remaining to payment milestone.`;
    } else if (days >= 30 && candidate.status === "Joined") {
      newStatus = "Completed 30 Days";
      notifType = "30_days";
      notifTitle = `📅 30 Days: ${candidate.name}`;
      notifMsg = `${candidate.name} has completed 30 days at ${candidate.company?.name || "the company"}.`;
    }

    if (newStatus !== candidate.status || candidate.daysCompleted !== days || newEligible !== candidate.is90DayEligible) {
      await db.candidate.update({
        where: { id: candidate.id },
        data: {
          daysCompleted: days,
          status: newStatus,
          is90DayEligible: newEligible,
        },
      });

      if (notifTitle) {
        for (const admin of admins) {
          const existing = await db.notification.findFirst({
            where: {
              userId: admin.id,
              candidateId: candidate.id,
              type: notifType,
            },
          });

          if (!existing) {
            await db.notification.create({
              data: {
                userId: admin.id,
                candidateId: candidate.id,
                type: notifType,
                title: notifTitle,
                message: notifMsg,
              },
            });
          }
        }
      }

      updatedMilestones++;
    }
  }

  // 2. Overdue Check: candidates who reached 105 days (90 days + 15 grace) with Pending payment
  const overdueDate = new Date(today);
  overdueDate.setDate(overdueDate.getDate() - 105);

  const overdueCandidates = await db.candidate.findMany({
    where: {
      joiningDate: { lte: overdueDate },
      paymentStatus: "Pending",
      is90DayEligible: true,
    },
    include: { company: true },
  });

  for (const c of overdueCandidates) {
    await db.candidate.update({
      where: { id: c.id },
      data: { paymentStatus: "Overdue" },
    });

    for (const admin of admins) {
      const existing = await db.notification.findFirst({
        where: {
          userId: admin.id,
          candidateId: c.id,
          type: "payment_overdue",
          isRead: false,
        },
      });

      if (!existing) {
        await db.notification.create({
          data: {
            userId: admin.id,
            candidateId: c.id,
            type: "payment_overdue",
            title: `⚠️ Overdue Payment: ${c.name}`,
            message: `Payment for ${c.name} at ${c.company?.name || "client"} is overdue. Immediate follow-up required.`,
          },
        });
      }
    }
    markedOverdue++;
  }

  return { updatedMilestones, markedOverdue };
}

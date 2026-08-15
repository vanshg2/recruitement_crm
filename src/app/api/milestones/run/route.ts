import { NextResponse } from "next/server";
import { runDayTrackingAutomation } from "@/lib/milestones";

export async function POST() {
  try {
    const results = await runDayTrackingAutomation();
    return NextResponse.json({
      success: true,
      message: `Updated ${results.updatedMilestones} candidate milestones and ${results.markedOverdue} overdue payments.`,
      data: results,
    });
  } catch (error) {
    console.error("Milestones runner error:", error);
    return NextResponse.json(
      { error: "Failed to recalculate milestones" },
      { status: 500 }
    );
  }
}

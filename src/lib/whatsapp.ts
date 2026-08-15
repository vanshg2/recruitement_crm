/**
 * WhatsApp Integration & Message Templates
 */

export const MESSAGE_TEMPLATES = {
  joining_reminder: (data: { name: string; company?: string; joiningDate?: string }) =>
    `📋 *Joining Reminder*\n\n` +
    `Dear ${data.name},\n\n` +
    `This is a reminder that your joining date at *${data.company || "the company"}* is scheduled for *${data.joiningDate || "the scheduled date"}*.\n\n` +
    `Please ensure you carry all required documents:\n` +
    `• Offer Letter\n` +
    `• Aadhar Card / PAN Card\n` +
    `• Educational Certificates\n` +
    `• Previous Experience Letters\n\n` +
    `Best regards,\nRecruitPro Team`,

  document_reminder: (data: { name: string }) =>
    `📄 *Document Submission Reminder*\n\n` +
    `Dear ${data.name},\n\n` +
    `We noticed that some of your documents are pending submission.\n\n` +
    `Kindly share the following at the earliest:\n` +
    `• Updated Resume\n` +
    `• Educational Certificates\n` +
    `• Government ID Proof\n\n` +
    `Please contact us if you need any assistance.\n\n` +
    `Best regards,\nRecruitPro Team`,

  selection_congratulations: (data: { name: string; designation?: string; company?: string; joiningDate?: string }) =>
    `🎉 *Congratulations!*\n\n` +
    `Dear ${data.name},\n\n` +
    `We are pleased to inform you that you have been *selected* for the position of *${data.designation || "Executive"}* at *${data.company || "the company"}*.\n\n` +
    `Your expected joining date is: *${data.joiningDate || "TBD"}*\n\n` +
    `We will be in touch with further details. Congratulations once again!\n\n` +
    `Best regards,\nRecruitPro Team`,

  follow_up: (data: { name: string }) =>
    `👋 *Quick Follow-up*\n\n` +
    `Dear ${data.name},\n\n` +
    `This is a quick follow-up regarding your placement status.\n\n` +
    `Kindly get in touch with us at your earliest convenience so we can assist you better.\n\n` +
    `Best regards,\nRecruitPro Team`,

  payment_confirmation: (data: { name: string; amount?: string | number }) =>
    `💰 *Payment Confirmation Request*\n\n` +
    `Dear Team,\n\n` +
    `This is to confirm that *${data.name}* has successfully completed *90 days* at your organization.\n\n` +
    `As per our agreement, the placement fee of *₹${Number(data.amount || 0).toLocaleString("en-IN")}* is now due.\n\n` +
    `Kindly arrange the payment at the earliest.\n\n` +
    `Thank you for your continued partnership.\n\n` +
    `Best regards,\nRecruitPro Team`,
};

export function cleanPhoneNumber(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.length === 10) {
    digits = "91" + digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    digits = "91" + digits.substring(1);
  }
  return digits;
}

export function getWhatsAppUrl(phone: string, message?: string): string {
  const cleaned = cleanPhoneNumber(phone);
  if (!cleaned) return "#";
  if (message) {
    return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
  }
  return `https://wa.me/${cleaned}`;
}

export function getTemplateOptions() {
  return [
    { key: "joining_reminder", label: "📋 Joining Reminder" },
    { key: "document_reminder", label: "📄 Document Reminder" },
    { key: "selection_congratulations", label: "🎉 Selection Congratulations" },
    { key: "follow_up", label: "👋 General Follow-up" },
    { key: "payment_confirmation", label: "💰 Payment Confirmation (Company)" },
  ];
}

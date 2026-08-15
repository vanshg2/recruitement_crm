import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export interface InvoiceData {
  invoiceNumber: string;
  invoiceDate: string;
  candidateName: string;
  designation?: string;
  joiningDate?: string;
  companyName: string;
  companyAddress?: string;
  companyGstin?: string;
  companyPan?: string;
  companyState?: string;
  placeOfSupply?: string;
  amount: number;
  applyIgst?: boolean;
  authorizedSignatory?: string;
  signatureImage?: string; // base64 data url
}

export const COMPANY_INFO = {
  name: "BLACK WOODS",
  gstin: "07DSOPM0015G1ZW",
  sacCode: "998512",
  stateCode: "06",
  stateName: "Haryana",
  igstRate: 18,
};

export function numberToWords(amount: number): string {
  const ones = [
    "", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine",
    "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen",
    "Seventeen", "Eighteen", "Nineteen",
  ];
  const tens = [
    "", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety",
  ];

  function helper(n: number): string {
    if (n < 20) return ones[n];
    if (n < 100) return tens[Math.floor(n / 10)] + (n % 10 ? " " + ones[n % 10] : "");
    if (n < 1000) return ones[Math.floor(n / 100)] + " Hundred" + (n % 100 ? " " + helper(n % 100) : "");
    if (n < 100000) return helper(Math.floor(n / 1000)) + " Thousand" + (n % 1000 ? " " + helper(n % 1000) : "");
    if (n < 10000000) return helper(Math.floor(n / 100000)) + " Lakh" + (n % 100000 ? " " + helper(n % 100000) : "");
    return helper(Math.floor(n / 10000000)) + " Crore" + (n % 10000000 ? " " + helper(n % 10000000) : "");
  }

  const intPart = Math.floor(amount);
  const paise = Math.round((amount - intPart) * 100);
  let words = intPart > 0 ? helper(intPart) : "Zero";
  if (paise > 0) {
    words += ` and ${helper(paise)} Paise`;
  }
  return words + " Only";
}

export function generateInvoicePdf(data: InvoiceData): jsPDF {
  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const baseAmount = Number(data.amount || 0);
  const applyIgst = data.applyIgst !== false;
  const igstAmount = applyIgst ? Math.round((baseAmount * COMPANY_INFO.igstRate) / 100) : 0;
  const totalAmount = baseAmount + igstAmount;

  // Header Box
  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.text("TAX INVOICE", 14, 20);

  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");

  // Right Header: Invoice meta
  doc.text(`TAX INVOICE NO: ${data.invoiceNumber || "BW/2026-01"}`, 196, 20, { align: "right" });
  doc.text(`DATE: ${data.invoiceDate || new Date().toISOString().split("T")[0]}`, 196, 25, { align: "right" });
  doc.text(`SAC Code - ${COMPANY_INFO.sacCode}`, 196, 30, { align: "right" });
  doc.text(`State Code - ${COMPANY_INFO.stateCode}`, 196, 35, { align: "right" });

  // Divider line
  doc.setDrawColor(200, 200, 200);
  doc.line(14, 40, 196, 40);

  // To & For Block
  doc.setFont("helvetica", "bold");
  doc.text("To (Client Details):", 14, 47);

  doc.text(`For: ${COMPANY_INFO.name}`, 196, 47, { align: "right" });
  doc.setFont("helvetica", "normal");
  doc.text(`GST NO: ${COMPANY_INFO.gstin}`, 196, 52, { align: "right" });

  // Client Address & details
  doc.setFont("helvetica", "bold");
  doc.text(data.companyName || "Client Company", 14, 53);
  doc.setFont("helvetica", "normal");

  let yOffset = 58;
  if (data.companyAddress) {
    const splitAddr = doc.splitTextToSize(data.companyAddress, 90);
    doc.text(splitAddr, 14, yOffset);
    yOffset += splitAddr.length * 4.5;
  }

  const stateStr = `State of Supply: ${COMPANY_INFO.stateCode}-${data.companyState || "Haryana"} | Country: INDIA`;
  doc.text(stateStr, 14, yOffset);
  yOffset += 5;

  if (data.companyGstin) {
    doc.text(`GSTIN - ${data.companyGstin}`, 14, yOffset);
    yOffset += 5;
  }
  if (data.placeOfSupply) {
    doc.text(`Place of Supply: ${data.placeOfSupply}`, 14, yOffset);
    yOffset += 5;
  }
  if (data.companyPan) {
    doc.text(`PAN No - ${data.companyPan}`, 14, yOffset);
    yOffset += 5;
  }

  yOffset += 4;

  // Table
  const tableData = [
    [
      "1",
      data.candidateName,
      data.designation || "Executive",
      data.joiningDate || "—",
      `₹ ${baseAmount.toLocaleString("en-IN")}`,
    ],
    ["", "", "Total Amount", "", `₹ ${baseAmount.toLocaleString("en-IN")}`],
    ["", "", `IGST @ ${COMPANY_INFO.igstRate}%`, "", `₹ ${igstAmount.toLocaleString("en-IN")}`],
    ["", "", "TOTAL PAYABLE WITH TAX", "", `₹ ${totalAmount.toLocaleString("en-IN")}`],
  ];

  autoTable(doc, {
    startY: yOffset,
    head: [["S.No", "Candidate Name", "Process / Role", "DOJ", "Amount (INR)"]],
    body: tableData,
    theme: "grid",
    headStyles: {
      fillColor: [30, 41, 59],
      textColor: [255, 255, 255],
      fontStyle: "bold",
      halign: "center",
    },
    columnStyles: {
      0: { halign: "center", cellWidth: 15 },
      1: { halign: "left", cellWidth: 55 },
      2: { halign: "center", cellWidth: 45 },
      3: { halign: "center", cellWidth: 35 },
      4: { halign: "right", cellWidth: 32, fontStyle: "bold" },
    },
    styles: {
      fontSize: 9,
      cellPadding: 3.5,
    },
  });

  // Amount in Words
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const finalY = (doc as any).lastAutoTable?.finalY || yOffset + 40;

  doc.setFont("helvetica", "bold");
  doc.text("Amount in Words:", 14, finalY + 10);
  doc.setFont("helvetica", "normal");
  doc.text(numberToWords(totalAmount), 45, finalY + 10);

  // Bank / Payment instructions
  doc.setDrawColor(220, 220, 220);
  doc.line(14, finalY + 16, 196, finalY + 16);

  doc.setFont("helvetica", "bold");
  doc.text("Authorized Signatory", 14, finalY + 30);

  // Signature on Right
  doc.setFont("helvetica", "bold");
  doc.text(`For ${COMPANY_INFO.name}`, 196, finalY + 30, { align: "right" });

  if (data.signatureImage) {
    try {
      doc.addImage(data.signatureImage, "PNG", 160, finalY + 33, 35, 15);
    } catch {
      // ignore
    }
  }

  doc.setFont("helvetica", "normal");
  doc.text(data.authorizedSignatory || "Himanshu Malik", 196, finalY + 52, { align: "right" });
  doc.text("Proprietor", 196, finalY + 57, { align: "right" });

  return doc;
}

import PDFDocument from 'pdfkit';

import { PermanentJobError, requirePositiveInt, requireText } from '../job-errors.js';
import type { ReceiptJob } from '../job-types.js';
import { writeStoredFile } from '../../storage/local-storage.js';

function rupees(amountPaise: number) {
  return (amountPaise / 100).toFixed(2);
}

function renderReceipt(job: ReceiptJob) {
  return new Promise<Buffer>((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 56 });
    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(18).text(job.academyName);
    doc.moveDown(0.4);
    doc.fontSize(12).text('Fee receipt');
    doc.moveDown();
    doc.fontSize(11).text(`Receipt number: ${job.receiptNumber}`);
    doc.text(`Date: ${job.paidOn}`);
    doc.text(`Student: ${job.studentName}`);
    if (job.course) doc.text(`Course: ${job.course}`);
    if (job.gstin) doc.text(`GSTIN: ${job.gstin}`);
    doc.moveDown();
    doc.fontSize(13).text(`Amount received: INR ${rupees(job.amountPaise)}`);
    doc.end();
  });
}

export async function handleReceipt(data: ReceiptJob) {
  const job: ReceiptJob = {
    tenantId: requireText(data.tenantId, 'tenantId'),
    idempotencyKey: requireText(data.idempotencyKey, 'idempotencyKey'),
    receiptNumber: requireText(data.receiptNumber, 'receiptNumber'),
    academyName: requireText(data.academyName, 'academyName'),
    studentName: requireText(data.studentName, 'studentName'),
    amountPaise: requirePositiveInt(data.amountPaise, 'amountPaise'),
    paidOn: requireText(data.paidOn, 'paidOn'),
    course: data.course?.trim() || undefined,
    gstin: data.gstin?.trim() || undefined,
    phone: data.phone?.trim() || undefined,
  };

  if (!/^\d{4}-\d{2}-\d{2}$/.test(job.paidOn)) {
    throw new PermanentJobError('paidOn must be YYYY-MM-DD');
  }

  const pdf = await renderReceipt(job);
  const path = await writeStoredFile(
    `tenants/${job.tenantId}/receipts/${job.receiptNumber}.pdf`,
    pdf,
  );

  return { path, receiptNumber: job.receiptNumber, phone: job.phone ?? null };
}

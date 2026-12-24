import { readFile } from 'node:fs/promises';

import { handleReceipt } from './receipt.handler.js';

describe('handleReceipt', () => {
  it('writes a receipt PDF', async () => {
    const result = await handleReceipt({
      tenantId: 'TNT-0001',
      idempotencyKey: 'receipt:RCP-1',
      receiptNumber: 'RCP-1',
      academyName: 'Tech Masters',
      studentName: 'Devika Suresh',
      amountPaise: 150000,
      paidOn: '2026-12-19',
    });

    const pdf = await readFile(result.path);
    expect(pdf.subarray(0, 4).toString()).toBe('%PDF');
    expect(result.receiptNumber).toBe('RCP-1');
  });
});

import { PermanentJobError, requireText } from '../job-errors.js';
import type { ReportJob } from '../job-types.js';
import { writeStoredFile } from '../../storage/local-storage.js';

function csvCell(value: string) {
  if (/[",\n]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

export async function handleReport(data: ReportJob) {
  const tenantId = requireText(data.tenantId, 'tenantId');
  const idempotencyKey = requireText(data.idempotencyKey, 'idempotencyKey');
  const reportName = requireText(data.reportName, 'reportName');
  if (!Array.isArray(data.columns) || data.columns.length === 0) {
    throw new PermanentJobError('columns are required');
  }
  if (!Array.isArray(data.rows)) {
    throw new PermanentJobError('rows are required');
  }

  const lines = [
    data.columns.map(csvCell).join(','),
    ...data.rows.map((row) => row.map((cell) => csvCell(String(cell))).join(',')),
  ];
  const path = await writeStoredFile(
    `tenants/${tenantId}/reports/${reportName}-${idempotencyKey}.csv`,
    `${lines.join('\n')}\n`,
  );

  return { path, rows: data.rows.length };
}

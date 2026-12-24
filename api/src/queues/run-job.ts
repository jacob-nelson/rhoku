import { UnrecoverableError, type Job } from 'bullmq';

import { PermanentJobError } from './job-errors.js';

export async function runJob<T>(job: Job, work: () => Promise<T> | T): Promise<T> {
  try {
    return await work();
  } catch (error) {
    if (error instanceof PermanentJobError) {
      throw new UnrecoverableError(error.message);
    }
    throw error;
  } finally {
    await job.updateProgress(100);
  }
}

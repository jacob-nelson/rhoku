import { handleReminderScan } from './scheduled.handler.js';

describe('handleReminderScan', () => {
  it('reports that the tenant registry is not connected', () => {
    expect(handleReminderScan({ scope: 'all' })).toEqual({
      queued: 0,
      reason: 'Tenant registry is not connected, so no reminder scan ran.',
    });
  });
});

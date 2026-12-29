import { handleReminderScan } from './scheduled.handler.js';

describe('handleReminderScan', () => {
  it('collects due instalments from the tenant registry', async () => {
    const database = {
      platform: () => ({
        orm: {
          public: {
            Tenant: {
              all: async () => [],
            },
          },
        },
      }),
    };

    await expect(handleReminderScan({ scope: 'all' }, database as never)).resolves.toEqual({
      queued: 0,
      instalments: [],
    });
  });
});

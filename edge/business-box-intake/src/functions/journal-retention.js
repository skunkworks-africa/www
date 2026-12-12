import {app} from '@azure/functions';
import {createRuntime} from '../azure-runtime.mjs';

app.timer('businessBoxJournalRetention', {
  schedule: '0 15 1 * * *',
  useMonitor: true,
  async handler(_timer, context) {
    if (process.env.BIB_JOURNAL_RETENTION_ENABLED !== 'true') return;

    try {
      const {journal} = await createRuntime(process.env);
      const deleted = await journal.expire(Number(process.env.BIB_JOURNAL_RETENTION_DAYS));
      context.log('Expired Business in a Box journal entries', deleted);
    } catch {
      throw new Error('Business in a Box journal expiry failed');
    }
  }
});

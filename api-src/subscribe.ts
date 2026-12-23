import { processSubscribeSubmission } from '../server/core/handlers.ts';
import { createVercelSubmissionHandler } from '../server/utils/vercelAdapter.ts';

export default createVercelSubmissionHandler({
  routePath: '/api/subscribe',
  errorMessage: 'Unable to complete your subscription right now.',
  process: processSubscribeSubmission,
});

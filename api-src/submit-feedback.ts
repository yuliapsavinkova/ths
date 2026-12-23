import { processFeedbackSubmission } from '../server/core/handlers.ts';
import { createVercelSubmissionHandler } from '../server/utils/vercelAdapter.ts';

export default createVercelSubmissionHandler({
  routePath: '/api/submit-feedback',
  errorMessage: 'Unable to deliver your feedback right now.',
  process: processFeedbackSubmission,
});

import { processBookingSubmission } from '../server/core/handlers.ts';
import { createVercelSubmissionHandler } from '../server/utils/vercelAdapter.ts';

export default createVercelSubmissionHandler({
  routePath: '/api/submit-booking',
  errorMessage: 'Unable to deliver your booking request right now.',
  process: processBookingSubmission,
});

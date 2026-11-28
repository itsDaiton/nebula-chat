import { errorEnvelopeSchema } from '@nebula-chat/errors';
import { jsonResponse } from '@server/utils/jsonResponse';

// A function, not a constant: the spec generator emits an empty schema for a response object it has already seen.
export const adminErrors = () => ({
  401: jsonResponse('Not signed in', errorEnvelopeSchema),
  403: jsonResponse(
    'An Admin short of two-factor (`TwoFactorRequired`); a signed-in non-Admin gets the unknown-route 404',
    errorEnvelopeSchema,
  ),
  500: jsonResponse('Internal server error', errorEnvelopeSchema),
});

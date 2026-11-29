import { z } from 'zod';
import { blankAsUnset } from '@server/env/blankAsUnset';

/** `OPERATOR_TOKEN`: 32+ characters, or unset to switch `/api/internal/*` off. */
export const operatorTokenSchema = blankAsUnset(z.string().min(32));

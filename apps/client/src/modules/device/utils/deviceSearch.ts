import { z } from 'zod';
import { optionalSearchText } from '@/routing/searchParams';

// `user_code`: the code `nebula login` printed; better-auth's device flow names the param.
export const deviceSearchSchema = z.object({
  user_code: optionalSearchText,
});

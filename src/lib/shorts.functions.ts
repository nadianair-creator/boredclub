import { createServerFn } from '@tanstack/react-start';
import { requireSupabaseAuth } from '@/integrations/supabase/auth-middleware';
import { shortFeedbackInput, shortsQueryInput } from './shorts';
// Each request spends the shared video-search allowance, so only signed-in people may ask.
export const getPersonalShorts = createServerFn({ method: 'POST' })
  .middleware([requireSupabaseAuth])
  .inputValidator(input => shortsQueryInput.parse(input))
  .handler(async ({ data }) => {
    const { fetchPersonalShorts } = await import('./shorts.server');
    return fetchPersonalShorts(data.query);
  });
export const rememberShort = createServerFn({ method: 'POST' })
  .inputValidator(input => shortFeedbackInput.parse(input))
  .handler(async ({ data }) => {
    const { saveShortFeedback } = await import('./shorts.server');
    return saveShortFeedback(data);
  });
export const clearShortsHistory = createServerFn({ method: 'POST' }).handler(async () => {
  const { forgetShorts } = await import('./shorts.server');
  return forgetShorts();
});

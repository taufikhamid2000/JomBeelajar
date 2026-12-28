import { usePreventRemove } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { useT } from '@/lib/i18n';
import { useConfirm } from './ConfirmDialog';

/**
 * For a page with a form: while `dirty`, asks before the page is left by going back, by a link that
 * replaces it, or (web) by refreshing or closing the tab. `Sheet` does the same for forms in a sheet.
 *
 * Returns a function to call after a save, just before navigating away.
 */
export function useLeaveGuard(dirty: boolean): () => void {
  const confirm = useConfirm();
  const t = useT().common;
  const [off, setOff] = useState(false);
  // Pages in tabs stay mounted: once the form is clean again, the next edit is guarded again.
  useEffect(() => {
    if (!dirty) setOff(false);
  }, [dirty]);
  const disable = usePreventRemove(dirty && !off, async ({ repeat }) => {
    if (!(await confirm({ title: t.discardTitle, message: t.discardBody, confirmLabel: t.discard }))) return;
    setOff(true);
    repeat();
  });
  return useCallback(() => {
    setOff(true);
    disable();
  }, [disable]);
}

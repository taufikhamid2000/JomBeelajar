import { createContext } from 'react';

/** Called by `Field` when its text changes, so the `Sheet` around it knows there is typed input to lose. Pages use `useLeaveGuard`. */
export const SheetTypedContext = createContext<() => void>(() => {});

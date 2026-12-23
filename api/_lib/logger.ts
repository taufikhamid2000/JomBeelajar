const DEBUG = process.env.NEXT_PUBLIC_LOG_LEVEL === 'debug';
const quiet = (...args: unknown[]) => {
  if (DEBUG) console.log(...args);
};

export const logger = {
  log: quiet,
  info: quiet,
  warn: (...args: unknown[]) => console.warn(...args),
  error: (...args: unknown[]) => console.error(...args),
};

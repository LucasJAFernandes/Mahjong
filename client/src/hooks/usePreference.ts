import { useEffect, useState } from 'react';
import { local } from '../lib/storage';

export function usePreference(key: string, initial: string) {
  const [value, setValue] = useState(() => local.read(key) ?? initial);
  useEffect(() => local.write(key, value), [key, value]);
  return [value, setValue] as const;
}

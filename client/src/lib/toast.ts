type Listener = (message: string) => void;
const listeners = new Set<Listener>();

export const toast = (message: string) => listeners.forEach((l) => l(message));

export function onToast(listener: Listener) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** A correr dentro da app Tauri (desktop ou telemóvel)? */
export const IS_TAURI = '__TAURI_INTERNALS__' in window;

/** Endereço do servidor online. Vazio = o mesmo domínio do site. */
export const SERVER_URL = (import.meta.env.VITE_SERVER_URL ?? '').trim().replace(/\/+$/, '');

/** Na app instalada o online precisa de saber onde está o servidor. */
export const ONLINE_AVAILABLE = !IS_TAURI || SERVER_URL !== '' || import.meta.env.DEV;

export function inviteLink(code: string): string | null {
  if (SERVER_URL) return `${SERVER_URL}/?mesa=${code}`;
  if (IS_TAURI) return null;
  return `${location.origin}${location.pathname}?mesa=${code}`;
}

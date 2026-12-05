/** Acesso ao armazenamento do browser, que pode falhar em modo privado. */
function wrap(get: () => Storage) {
  return {
    read(key: string): string | null {
      try {
        return get().getItem(key);
      } catch {
        return null;
      }
    },
    write(key: string, value: string | null) {
      try {
        if (value === null) get().removeItem(key);
        else get().setItem(key, value);
      } catch {
        /* sem armazenamento: o jogo funciona na mesma */
      }
    },
  };
}

export const local = wrap(() => localStorage);
export const session = wrap(() => sessionStorage);

/**
 * Identificação anónima deste separador. Permite recuperar o lugar na mesa
 * depois de recarregar a página.
 */
export function playerToken(): string {
  let token = session.read('mj_token');
  if (!token) {
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    token = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
    session.write('mj_token', token);
  }
  return token;
}

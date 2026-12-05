import type { PlayerView } from '@mahjong/shared';
import { useState } from 'react';
import { useI18n } from '../../lib/i18n';

/** O grande "Pung!", "Kong!" ou "Hu!" no meio da mesa. */
export function Banner({ view }: { view: PlayerView }) {
  const { bannerText } = useI18n();
  const [latest, setLatest] = useState(view.banner);
  // guarda o último aviso para a animação terminar mesmo que o estado avance
  if (view.banner && view.banner.id !== latest?.id) setLatest(view.banner);
  if (!latest) return null;
  return (
    <div
      key={latest.id}
      role="status"
      className="pointer-events-none absolute top-[46%] left-1/2 z-20 animate-banner font-serif text-[clamp(34px,9vw,68px)] font-black whitespace-nowrap text-ivory [text-shadow:0_4px_0_var(--color-lacquer),0_0_30px_rgb(0_0_0/.6)]"
    >
      {bannerText(latest.text)}
      <small className="block text-center font-sans text-sm font-semibold text-gold [text-shadow:none]">
        {view.seats[latest.seat]?.name}
      </small>
    </div>
  );
}

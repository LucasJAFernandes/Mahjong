import type { ButtonHTMLAttributes } from 'react';
import { cx } from '../lib/cx';

const VARIANTS = {
  default: 'border-line bg-panel-2 hover:border-white/30 hover:bg-[var(--color-panel-hover)]',
  active: 'border-gold bg-panel-2 text-gold hover:bg-[var(--color-panel-hover)]',
  primary: 'border-[#c0554b] bg-lacquer text-white hover:bg-lacquer-hi',
  gold: 'border-[#f1d27e] bg-gold text-[#2a2005] hover:bg-[#f0c966]',
};

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof VARIANTS;
  small?: boolean;
}

export function Button({ variant = 'default', small, className, ...props }: Props) {
  return (
    <button
      type="button"
      className={cx(
        'inline-flex items-center justify-center gap-0.5 border font-semibold transition active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45',
        small ? 'rounded-lg px-2.5 py-[5px] text-[12.5px]' : 'rounded-[10px] px-3.5 py-2',
        VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}

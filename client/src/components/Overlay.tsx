import type { ReactNode } from 'react';
import { cx } from '../lib/cx';

interface Props {
  label: string;
  className?: string;
  onDismiss?: () => void;
  children: ReactNode;
}

export function Overlay({ label, className, onDismiss, children }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 grid animate-fade place-items-center overflow-auto bg-[rgb(3_12_8/.74)] pt-[max(12px,env(safe-area-inset-top,0px))] pr-[max(12px,env(safe-area-inset-right,0px))] pb-[max(12px,env(safe-area-inset-bottom,0px))] pl-[max(12px,env(safe-area-inset-left,0px))] backdrop-blur-[3px]"
      onClick={(e) => e.target === e.currentTarget && onDismiss?.()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={label}
        className={cx('max-h-[calc(100dvh-24px)] w-[min(720px,100%)] animate-rise overflow-auto rounded-[18px] border border-white/20 bg-panel p-[18px]', className)}
      >
        {children}
      </div>
    </div>
  );
}

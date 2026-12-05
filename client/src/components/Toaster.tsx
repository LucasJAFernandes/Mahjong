import { useEffect, useState } from 'react';
import { onToast } from '../lib/toast';

export function Toaster() {
  const [message, setMessage] = useState<{ id: number; text: string } | null>(null);

  useEffect(() => onToast((text) => setMessage({ id: Date.now(), text })), []);
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), 3800);
    return () => clearTimeout(timer);
  }, [message]);

  if (!message) return null;
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-[max(18px,env(safe-area-inset-bottom,0px))] z-90 flex justify-center px-4">
      <div key={message.id} className="animate-rise rounded-xl border border-gold-dim bg-inset px-4 py-[9px] text-center">
        {message.text}
      </div>
    </div>
  );
}

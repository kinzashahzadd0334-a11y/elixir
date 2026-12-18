import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

const ANNOUNCEMENTS = [
  'Complimentary express delivery across Pakistan on orders above PKR 15,000',
  'Limited Atelier Batch: Midnight Amber Extrait — numbered autumn maceration',
  'Enjoy 10% courtesy privilege with code ELIXIR10 at checkout',
];

export function AnnouncementBar({
  visible,
  onDismiss,
}: {
  visible: boolean;
  onDismiss: () => void;
}) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!visible) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.matches) return;
    const timer = window.setInterval(() => {
      setIndex((i) => (i + 1) % ANNOUNCEMENTS.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [visible]);

  if (!visible) return null;

  return (
    <div className="relative z-50 flex h-9 items-center justify-center bg-[#123B32] px-10 text-center text-[11px] tracking-[0.14em] text-[#F7F3EB] uppercase">
      <div className="relative w-full max-w-2xl overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.p
            key={index}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.3 }}
            className="truncate font-medium"
          >
            {ANNOUNCEMENTS[index]}
          </motion.p>
        </AnimatePresence>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss announcement"
        className="absolute right-3 flex h-7 w-7 items-center justify-center text-[#C6A46C] transition-colors hover:text-[#F7F3EB]"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

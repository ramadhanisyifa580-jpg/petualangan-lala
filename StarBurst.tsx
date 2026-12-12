import React from 'react';
import { motion, AnimatePresence } from 'motion/react';

interface StarBurstProps {
  active: boolean;
  message?: string;
}

const STARS = [
  { x: -130, y: -80, delay: 0, scale: 1.15, color: '#FACC15' },
  { x: 130, y: -75, delay: 0.04, scale: 1.2, color: '#FB923C' },
  { x: -155, y: 15, delay: 0.08, scale: 0.95, color: '#4ADE80' },
  { x: 155, y: 20, delay: 0.06, scale: 1.0, color: '#38BDF8' },
  { x: -70, y: -130, delay: 0.1, scale: 1.25, color: '#FDE047' },
  { x: 70, y: -125, delay: 0.05, scale: 1.0, color: '#F472B6' },
  { x: 0, y: -145, delay: 0.02, scale: 1.3, color: '#FACC15' },
];

export const StarBurst: React.FC<StarBurstProps> = ({ active, message = 'Hebat! Kamu berhasil!' }) => {
  return (
    <AnimatePresence>
      {active && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center"
        >
          <div className="relative flex items-center justify-center">
            {STARS.map((star, idx) => (
              <motion.svg
                key={idx}
                viewBox="0 0 48 48"
                initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
                animate={{
                  x: star.x,
                  y: star.y,
                  scale: [0, star.scale, 0.85],
                  rotate: [0, 180],
                  opacity: [1, 1, 0],
                }}
                transition={{ duration: 1.05, delay: star.delay, ease: 'easeOut' }}
                className="absolute w-12 h-12 drop-shadow"
              >
                <path
                  d="M24 3 L29.8 16.2 L44 17.6 L33.2 27.1 L36.4 41 L24 33.6 L11.6 41 L14.8 27.1 L4 17.6 L18.2 16.2 Z"
                  fill={star.color}
                  stroke="#FFFFFF"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                />
              </motion.svg>
            ))}

            <motion.div
              initial={{ scale: 0.65, y: 16, opacity: 0 }}
              animate={{ scale: 1, y: 0, opacity: 1 }}
              exit={{ scale: 0.85, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 18 }}
              className="px-7 py-4 rounded-3xl bg-amber-300 border-4 border-white shadow-[0_14px_30px_rgba(217,119,6,0.4)] text-amber-950 font-display font-bold text-2xl sm:text-3xl text-center"
            >
              {message}
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

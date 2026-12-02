import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface OdometerCounterProps {
  value: number;
  className?: string;
}

export const OdometerCounter: React.FC<OdometerCounterProps> = ({ value, className = '' }) => {
  return (
    <span className={`relative inline-flex overflow-hidden h-4 leading-4 align-middle ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          initial={{ y: 10, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: -10, opacity: 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
          className="inline-block tabular-nums"
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
};

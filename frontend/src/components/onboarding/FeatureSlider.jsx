import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const features = [
  { icon: '📅', text: 'Campaigns — Keep all your brand deals in one place.' },
  { icon: '📧', text: 'Email Parsing — Turn messy emails into ready-to-go campaigns.' },
  { icon: '🖼️', text: 'Proofs — Drop links & screenshots, no messy email chains.' },
  { icon: '⚖️', text: 'Rights — Track who owns what (and for how long).' },
  { icon: '💸', text: 'Invoices — Auto-generate, no Excel required.' },
  { icon: '⏰', text: 'Payments — Never chase brands again (Clara’s got you).' },
];

const variants = {
  enter: (direction) => ({
    x: direction > 0 ? 1000 : -1000,
    opacity: 0,
  }),
  center: {
    zIndex: 1,
    x: 0,
    opacity: 1,
  },
  exit: (direction) => ({
    zIndex: 0,
    x: direction < 0 ? 1000 : -1000,
    opacity: 0,
  }),
};

export default function FeatureSlider() {
  const [[page, direction], setPage] = useState([0, 0]);
  const [isPaused, setIsPaused] = useState(false);

  const paginate = useCallback((newDirection) => {
    setPage(([currentPage]) => [currentPage + newDirection, newDirection]);
  }, []);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      paginate(1);
    }, 4000);
    return () => clearInterval(interval);
  }, [isPaused, paginate]);

  const featureIndex = ((page % features.length) + features.length) % features.length;

  return (
    <div
      className="relative w-full max-w-2xl mx-auto h-24 flex items-center justify-center"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <AnimatePresence initial={false} custom={direction}>
        <motion.div
          key={page}
          custom={direction}
          variants={variants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={{
            x: { type: 'spring', stiffness: 300, damping: 30 },
            opacity: { duration: 0.2 },
          }}
          className="absolute w-full px-4 text-center"
        >
          <p className="text-xl sm:text-2xl font-bold text-slate-700 font-sans">
            <span className="mr-3">{features[featureIndex].icon}</span>
            {features[featureIndex].text}
          </p>
        </motion.div>
      </AnimatePresence>
      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 flex space-x-2">
        {features.map((_, i) => (
          <div
            key={i}
            onClick={() => setPage([i, i > featureIndex ? 1 : -1])}
            className={`w-2.5 h-2.5 rounded-full cursor-pointer transition-all duration-300 ${
              featureIndex === i ? 'bg-blue-600 scale-125' : 'bg-slate-300 hover:bg-slate-400'
            }`}
          />
        ))}
      </div>
    </div>
  );
}
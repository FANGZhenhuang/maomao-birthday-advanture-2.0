import type {Variants} from 'motion/react';

export const pageSlideVariants: Variants = {
  enter: (direction: number) => ({
    x: direction > 0 ? '100%' : '-100%',
  }),
  center: {
    x: '0%',
  },
  exit: (direction: number) => ({
    x: direction > 0 ? '-100%' : '100%',
  }),
};

export const pageSlideTransition = {
  duration: 0.52,
  ease: [0.22, 1, 0.36, 1] as const,
};

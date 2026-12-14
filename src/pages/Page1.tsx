import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';

interface Page1Props {
  direction: number;
}

export function Page1({direction}: Page1Props) {
  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col items-center justify-center bg-white px-6 select-none will-change-transform"
    >
      <div className="flex flex-col items-center justify-center">
        {/* Spacer matching the centered PinkArrowButton in the overlay layer */}
        <div className="h-56 w-56 sm:h-60 sm:w-60" aria-hidden="true" />

        <motion.p
          animate={{
            opacity: [0.35, 1, 0.35],
            y: [4, -4, 4],
          }}
          transition={{
            duration: 3.4,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="mt-6 text-[25px] font-normal tracking-[0.06em] text-[#FF2A92]"
        >
          点击空白处 等待音乐开始
        </motion.p>
      </div>
    </motion.section>
  );
}

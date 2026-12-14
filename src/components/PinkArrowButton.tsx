import type {MouseEvent} from 'react';
import {motion} from 'motion/react';

interface PinkArrowButtonProps {
  mode: 'hero' | 'docked';
  arrowDirection?: 'right' | 'left';
  caption?: string;
  disabled?: boolean;
  shakeKey?: number;
  onClick: (e: MouseEvent<HTMLButtonElement>) => void;
  ariaLabel: string;
}

export function PinkArrowButton({
  mode,
  arrowDirection = 'right',
  caption,
  disabled = false,
  shakeKey = 0,
  onClick,
  ariaLabel,
}: PinkArrowButtonProps) {
  const isHero = mode === 'hero';
  const isLeft = arrowDirection === 'left';

  return (
    <div className="pointer-events-none flex flex-col items-center">
      <motion.button
        type="button"
        layout
        disabled={disabled}
        aria-disabled={disabled}
        aria-label={ariaLabel}
        onClick={disabled ? undefined : onClick}
        transition={{
          layout: {
            duration: 0.56,
            ease: [0.22, 1, 0.36, 1],
          },
          opacity: {duration: 0.2},
        }}
        animate={{
          opacity: disabled ? 0.3 : 1,
        }}
        className={`pointer-events-auto relative flex shrink-0 items-center justify-center rounded-full touch-manipulation will-change-transform focus-visible:outline-2 focus-visible:outline-offset-6 focus-visible:outline-[#FF2A92] ${
          isHero ? 'h-56 w-56 cursor-pointer sm:h-60 sm:w-60' : 'h-16 w-16'
        } ${disabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <motion.div
          key={`shake-${shakeKey}`}
          className="h-full w-full"
          initial={false}
          animate={
            isHero
              ? {
                  y: [0, -10, 0, 6, 0],
                  scale: [0.965, 1.035, 0.985, 1.02, 0.965],
                  x: 0,
                }
              : shakeKey > 0
                ? {
                    x: [0, -10, 10, -8, 8, -4, 4, 0],
                    y: 0,
                    scale: 1,
                  }
                : {
                    x: 0,
                    y: 0,
                    scale: 1,
                  }
          }
          transition={
            isHero
              ? {
                  duration: 5.2,
                  repeat: Infinity,
                  ease: 'easeInOut',
                }
              : shakeKey > 0
                ? {
                    duration: 0.42,
                    ease: 'easeInOut',
                  }
                : {duration: 0}
          }
        >
          <svg
            viewBox="0 0 240 240"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className="h-full w-full"
            aria-hidden="true"
          >
            <circle
              cx="120"
              cy="120"
              r="111"
              stroke="#FF2A92"
              strokeWidth={isHero ? 8 : 10}
            />
            {isLeft ? (
              <>
                <path
                  d="M156 120H89"
                  stroke="#FF2A92"
                  strokeWidth={isHero ? 8 : 10}
                  strokeLinecap="butt"
                />
                <path
                  d="M114 95L89 120L114 145"
                  stroke="#FF2A92"
                  strokeWidth={isHero ? 8 : 10}
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                />
              </>
            ) : (
              <>
                <path
                  d="M84 120H151"
                  stroke="#FF2A92"
                  strokeWidth={isHero ? 8 : 10}
                  strokeLinecap="butt"
                />
                <path
                  d="M126 95L151 120L126 145"
                  stroke="#FF2A92"
                  strokeWidth={isHero ? 8 : 10}
                  strokeLinecap="butt"
                  strokeLinejoin="miter"
                />
              </>
            )}
          </svg>
        </motion.div>
      </motion.button>

      {caption && (
        <span className="mt-1.5 text-[11px] leading-none font-normal tracking-[0.08em] text-[#FF2A92]/45">
          {caption}
        </span>
      )}
    </div>
  );
}

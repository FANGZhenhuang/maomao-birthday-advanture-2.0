import {useEffect, useState} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playVoice} from '../utils/voice';

export type Page6Phase =
  | 'monkey_entering'
  | 'monkey_ready'
  | 'monkey_typing'
  | 'monkey_done';

export const PAGE6_SPEAKER_CHARS = Array.from('小猴果：');
export const PAGE6_DIALOGUE_TEXT = [
  '我根据密码，找到了这个东西！',
  '希望对你有用，',
  '也许我们能用它发现点什么！',
].join('\n');
export const PAGE6_DIALOGUE_CHARS = Array.from(PAGE6_DIALOGUE_TEXT);

export const PAGE6_TOTAL_CHARS =
  PAGE6_SPEAKER_CHARS.length + PAGE6_DIALOGUE_CHARS.length;

interface Page6Props {
  direction: number;
  phase: Page6Phase;
  typedCount: number;
  onMonkeyArrived: () => void;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
}

export function Page6({
  direction,
  phase,
  typedCount,
  onMonkeyArrived,
  onAdvanceTyping,
  onCompleteTyping,
}: Page6Props) {
  useEffect(() => {
    if (phase === 'monkey_typing') {
      playVoice('monkey2');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'monkey_typing') return;

    if (typedCount >= PAGE6_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE6_SPEAKER_CHARS.length;
    const currentChar = isSpeaker
      ? PAGE6_SPEAKER_CHARS[typedCount]
      : PAGE6_DIALOGUE_CHARS[typedCount - PAGE6_SPEAKER_CHARS.length];

    const delay = isSpeaker ? 35 : currentChar === '\n' ? 150 : 136;

    const timer = window.setTimeout(() => {
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const showText = phase === 'monkey_typing' || phase === 'monkey_done';
  const speakerText = showText
    ? PAGE6_SPEAKER_CHARS.slice(
        0,
        Math.min(typedCount, PAGE6_SPEAKER_CHARS.length),
      ).join('')
    : '';

  const bodyCount = showText
    ? Math.max(0, typedCount - PAGE6_SPEAKER_CHARS.length)
    : 0;
  const bodyText = PAGE6_DIALOGUE_CHARS.slice(0, bodyCount).join('');

  const shouldSkipMonkeyEnter = phase !== 'monkey_entering';
  const showFlashlight = phase === 'monkey_done';
  const mountedCompletedRef = useState(() => phase === 'monkey_done')[0];

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-white px-7 pt-14 pb-28 select-none will-change-transform"
    >
      {/* Top-left circled number 2 */}
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#FF2A92] text-[24px] leading-none font-normal text-[#FF2A92]">
        2
      </div>

      {/* 小猴果 hops from off-screen right to left into position */}
      <div className="mt-8 h-[104px] w-full shrink-0">
        <motion.img
          src="/assets/aistudio/monkey_50e45f72.png"
          alt="小猴果"
          referrerPolicy="no-referrer"
          draggable={false}
          initial={
            shouldSkipMonkeyEnter
              ? {x: 0, y: 0, rotate: 0}
              : {x: 380, y: 0, rotate: 0}
          }
          animate={
            shouldSkipMonkeyEnter
              ? {x: 0, y: 0, rotate: 0}
              : {
                  x: [380, 330, 280, 230, 180, 130, 82, 38, 0],
                  y: [0, -44, 0, -38, 0, -30, 0, -18, 0],
                  rotate: [0, -8, 4, -7, 4, -5, 3, -3, 0],
                }
          }
          transition={
            shouldSkipMonkeyEnter
              ? {duration: 0}
              : {
                  delay: 0.25,
                  duration: 1.35,
                  times: [0, 0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875, 1],
                  ease: 'easeInOut',
                }
          }
          onAnimationComplete={() => {
            if (phase === 'monkey_entering') {
              onMonkeyArrived();
            }
          }}
          className="pointer-events-none h-auto w-[128px] object-contain"
        />
      </div>

      {/* Typewriter dialogue */}
      <div className="mt-3 min-h-[150px] w-full text-left text-[#FF2A92]">
        {showText && (
          <>
            <h2 className="min-h-[36px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h2>
            <p className="mt-5 whitespace-pre-line text-[18px] leading-[1.65] font-normal tracking-[0.03em]">
              {bodyText}
            </p>
          </>
        )}
      </div>

      {/* Flashlight fades in below text after dialogue finishes */}
      {showFlashlight && (
        <motion.div
          initial={mountedCompletedRef ? false : {opacity: 0, y: 6}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: mountedCompletedRef ? 0 : 0.85, ease: 'easeOut'}}
          className="mt-10 flex w-full items-center justify-center"
        >
          <img
            src="/assets/aistudio/light_7c21faa8.png"
            alt="小手电筒"
            referrerPolicy="no-referrer"
            draggable={false}
            className="pointer-events-none h-auto w-[42px] object-contain"
          />
        </motion.div>
      )}
    </motion.section>
  );
}

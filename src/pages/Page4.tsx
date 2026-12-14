import {useEffect} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playVoice} from '../utils/voice';

export type Page4Phase = 'dog_entering' | 'dog_ready' | 'dog_typing' | 'dog_done';

export const PAGE4_SPEAKER = '小狗鱼：';
export const PAGE4_DIALOGUE = [
  '我闻到了！',
  '有一个地方，',
  '对于某个家庭成员来说尤其重要',
  '这个地方从来不会动，',
  '但失去它，那个成员将没法活下去。',
  '当靠近它，那个家庭成员会很开心。',
].join('\n');

const UNDERLINE_TARGET = '某个家庭成员';
const UNDERLINE_START = PAGE4_DIALOGUE.indexOf(UNDERLINE_TARGET);
const UNDERLINE_END = UNDERLINE_START + UNDERLINE_TARGET.length;

export const PAGE4_TOTAL_CHARS = PAGE4_SPEAKER.length + PAGE4_DIALOGUE.length;

interface Page4Props {
  direction: number;
  phase: Page4Phase;
  typedCount: number;
  onDogArrived: () => void;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
}

export function Page4({
  direction,
  phase,
  typedCount,
  onDogArrived,
  onAdvanceTyping,
  onCompleteTyping,
}: Page4Props) {
  useEffect(() => {
    if (phase === 'dog_typing') {
      playVoice('dog2');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'dog_typing') return;

    if (typedCount >= PAGE4_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE4_SPEAKER.length;
    const currentChar = isSpeaker
      ? PAGE4_SPEAKER[typedCount]
      : PAGE4_DIALOGUE[typedCount - PAGE4_SPEAKER.length];

    const delay = isSpeaker ? 35 : currentChar === '\n' ? 110 : 105;

    const timer = window.setTimeout(() => {
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const showText = phase === 'dog_typing' || phase === 'dog_done';
  const speakerText = showText
    ? PAGE4_SPEAKER.slice(0, Math.min(typedCount, PAGE4_SPEAKER.length))
    : '';

  const bodyCount = showText
    ? Math.max(0, typedCount - PAGE4_SPEAKER.length)
    : 0;

  const partBeforeUnderline = PAGE4_DIALOGUE.slice(
    0,
    Math.min(bodyCount, UNDERLINE_START),
  );
  const partUnderlined =
    bodyCount > UNDERLINE_START
      ? PAGE4_DIALOGUE.slice(
          UNDERLINE_START,
          Math.min(bodyCount, UNDERLINE_END),
        )
      : '';
  const partAfterUnderline =
    bodyCount > UNDERLINE_END
      ? PAGE4_DIALOGUE.slice(UNDERLINE_END, bodyCount)
      : '';

  const shouldSkipDogEnter = phase !== 'dog_entering';

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-white px-7 pt-14 pb-28 select-none"
    >
      {/* Top-left circled number 1 */}
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[2.5px] border-[#FF2A92] text-[24px] leading-none font-normal text-[#FF2A92]">
        1
      </div>

      {/* Dog-fish swimming in from left */}
      <div className="mt-8 h-[106px] w-full shrink-0">
        <motion.img
          src="/assets/aistudio/dog_4c578329.png"
          alt="小狗鱼"
          referrerPolicy="no-referrer"
          draggable={false}
          initial={
            shouldSkipDogEnter ? {x: 0, y: 0, rotate: 0} : {x: -240, y: 0, rotate: 0}
          }
          animate={{
            x: 0,
            y: shouldSkipDogEnter ? 0 : [0, -10, 8, -7, 4, 0],
            rotate: shouldSkipDogEnter ? 0 : [0, -6, 6, -4, 3, 0],
          }}
          transition={
            shouldSkipDogEnter
              ? {duration: 0}
              : {
                  delay: 0.25,
                  duration: 1.15,
                  ease: 'easeInOut',
                }
          }
          onAnimationComplete={() => {
            if (phase === 'dog_entering') {
              onDogArrived();
            }
          }}
          className="pointer-events-none h-auto w-[136px] object-contain"
        />
      </div>

      {/* Typewriter dialogue */}
      <div className="mt-3 w-full text-left text-[#0084FF]">
        {showText && (
          <>
            <h2 className="min-h-[36px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h2>
            <p className="mt-5 whitespace-pre-line text-[18px] leading-[1.65] font-normal tracking-[0.03em]">
              {partBeforeUnderline}
              {partUnderlined && (
                <span className="underline decoration-[#0084FF] decoration-[1.5px] underline-offset-[4px]">
                  {partUnderlined}
                </span>
              )}
              {partAfterUnderline}
            </p>
          </>
        )}
      </div>
    </motion.section>
  );
}

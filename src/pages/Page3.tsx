import {useEffect} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playVoice} from '../utils/voice';

export type Page3Phase =
  | 'monkey_entering'
  | 'monkey_ready'
  | 'monkey_typing'
  | 'monkey_done'
  | 'dog_entering'
  | 'dog_ready'
  | 'dog_typing'
  | 'dog_done';

export const MONKEY_SPEAKER = '小猴果：';
export const MONKEY_DIALOGUE = '怎么办怎么办！茅茅的礼物被偷走了！我们得去找找！';
export const MONKEY_TOTAL_CHARS =
  MONKEY_SPEAKER.length + MONKEY_DIALOGUE.length;

export const DOG_SPEAKER = '小狗鱼：';
export const DOG_DIALOGUE =
  '别急！我已经闻到了一点线索，\n让我们一起来找找它……';
export const DOG_TOTAL_CHARS = DOG_SPEAKER.length + DOG_DIALOGUE.length;

interface Page3Props {
  direction: number;
  phase: Page3Phase;
  monkeyTypedCount: number;
  dogTypedCount: number;
  onMonkeyArrived: () => void;
  onAdvanceMonkeyTyping: () => void;
  onCompleteMonkeyTyping: () => void;
  onDogArrived: () => void;
  onAdvanceDogTyping: () => void;
  onCompleteDogTyping: () => void;
}

export function Page3({
  direction,
  phase,
  monkeyTypedCount,
  dogTypedCount,
  onMonkeyArrived,
  onAdvanceMonkeyTyping,
  onCompleteMonkeyTyping,
  onDogArrived,
  onAdvanceDogTyping,
  onCompleteDogTyping,
}: Page3Props) {
  useEffect(() => {
    if (phase === 'monkey_typing') {
      playVoice('monkey1');
    } else if (phase === 'dog_typing') {
      playVoice('dog1');
    }
  }, [phase]);

  // Typewriter for Monkey
  useEffect(() => {
    if (phase !== 'monkey_typing') return;

    if (monkeyTypedCount >= MONKEY_TOTAL_CHARS) {
      onCompleteMonkeyTyping();
      return;
    }

    const isSpeaker = monkeyTypedCount < MONKEY_SPEAKER.length;
    const delay = isSpeaker ? 40 : 162;

    const timer = window.setTimeout(() => {
      onAdvanceMonkeyTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    phase,
    monkeyTypedCount,
    onAdvanceMonkeyTyping,
    onCompleteMonkeyTyping,
  ]);

  // Typewriter for Dog-fish
  useEffect(() => {
    if (phase !== 'dog_typing') return;

    if (dogTypedCount >= DOG_TOTAL_CHARS) {
      onCompleteDogTyping();
      return;
    }

    const isSpeaker = dogTypedCount < DOG_SPEAKER.length;
    const currentChar = isSpeaker
      ? DOG_SPEAKER[dogTypedCount]
      : DOG_DIALOGUE[dogTypedCount - DOG_SPEAKER.length];

    const delay = isSpeaker ? 30 : currentChar === '\n' ? 110 : 118;

    const timer = window.setTimeout(() => {
      onAdvanceDogTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, dogTypedCount, onAdvanceDogTyping, onCompleteDogTyping]);

  const showMonkeyText =
    phase !== 'monkey_entering' && phase !== 'monkey_ready';
  const monkeySpeakerText = showMonkeyText
    ? MONKEY_SPEAKER.slice(0, Math.min(monkeyTypedCount, MONKEY_SPEAKER.length))
    : '';
  const monkeyBodyText =
    showMonkeyText && monkeyTypedCount > MONKEY_SPEAKER.length
      ? MONKEY_DIALOGUE.slice(0, monkeyTypedCount - MONKEY_SPEAKER.length)
      : '';

  const showDog =
    phase === 'dog_entering' ||
    phase === 'dog_ready' ||
    phase === 'dog_typing' ||
    phase === 'dog_done';

  const showDogText = phase === 'dog_typing' || phase === 'dog_done';
  const dogSpeakerText = showDogText
    ? DOG_SPEAKER.slice(0, Math.min(dogTypedCount, DOG_SPEAKER.length))
    : '';
  const dogBodyText =
    showDogText && dogTypedCount > DOG_SPEAKER.length
      ? DOG_DIALOGUE.slice(0, dogTypedCount - DOG_SPEAKER.length)
      : '';

  const shouldSkipMonkeyEnter = phase !== 'monkey_entering';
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
      {/* Top Character: 小猴果 (rolls in from off-screen right) */}
      <div className="w-full">
        <div className="h-[100px] w-full">
          <motion.img
            src="/assets/aistudio/monkey_50e45f72.png"
            alt="小猴果"
            referrerPolicy="no-referrer"
            draggable={false}
            initial={shouldSkipMonkeyEnter ? {x: 0, rotate: 0} : {x: 380, rotate: 720}}
            animate={{x: 0, rotate: 0}}
            transition={
              shouldSkipMonkeyEnter
                ? {duration: 0}
                : {
                    delay: 0.35,
                    duration: 1.05,
                    ease: [0.22, 1, 0.36, 1],
                  }
            }
            onAnimationComplete={() => {
              if (phase === 'monkey_entering') {
                onMonkeyArrived();
              }
            }}
            className="pointer-events-none h-auto w-[124px] object-contain"
          />
        </div>

        <div className="mt-3 min-h-[104px] text-left text-[#FF2A92]">
          {showMonkeyText && (
            <>
              <h2 className="min-h-[34px] text-[24px] leading-snug font-normal tracking-[0.04em]">
                {monkeySpeakerText}
              </h2>
              <p className="mt-1.5 text-[18px] leading-[1.55] font-normal tracking-[0.03em]">
                {monkeyBodyText}
              </p>
            </>
          )}
        </div>
      </div>

      {/* Bottom Character: 小狗鱼 (swims in from off-screen left) */}
      <div className="mt-6 w-full">
        <div className="h-[102px] w-full">
          {showDog && (
            <motion.img
              src="/assets/aistudio/dog_4c578329.png"
              alt="小狗鱼"
              referrerPolicy="no-referrer"
              draggable={false}
              initial={shouldSkipDogEnter ? {x: 0, y: 0, rotate: 0} : {x: -240, y: 0, rotate: 0}}
              animate={{
                x: 0,
                y: [0, -10, 8, -7, 4, 0],
                rotate: [0, -6, 6, -4, 3, 0],
              }}
              transition={
                shouldSkipDogEnter
                  ? {duration: 0}
                  : {
                      duration: 1.15,
                      ease: 'easeInOut',
                    }
              }
              onAnimationComplete={() => {
                if (phase === 'dog_entering') {
                  onDogArrived();
                }
              }}
              className="pointer-events-none h-auto w-[134px] object-contain"
            />
          )}
        </div>

        <div className="mt-3 min-h-[104px] text-left text-[#0084FF]">
          {showDogText && (
            <>
              <h2 className="min-h-[34px] text-[24px] leading-snug font-normal tracking-[0.04em]">
                {dogSpeakerText}
              </h2>
              <p className="mt-1.5 whitespace-pre-line text-[18px] leading-[1.55] font-normal tracking-[0.03em]">
                {dogBodyText}
              </p>
            </>
          )}
        </div>
      </div>
    </motion.section>
  );
}

import {useEffect, useRef} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playKeyTap, playSuccessChime} from '../utils/sound';
import {playVoice} from '../utils/voice';

export type Page5Phase = 'dog_entering' | 'dog_ready' | 'dog_typing' | 'dog_done';

export const PAGE5_TARGET_PASSWORD = '20261218';

export const PAGE5_SPEAKER = '小狗鱼：';
export const PAGE5_DIALOGUE = [
  '你找到了吗？',
  '我闻到上面有密码的味道，',
  '也许我们能找到下一个线索！',
].join('\n');

const UNDERLINE_TARGET = '密码的味道';
const UNDERLINE_START = PAGE5_DIALOGUE.indexOf(UNDERLINE_TARGET);
const UNDERLINE_END = UNDERLINE_START + UNDERLINE_TARGET.length;

export const PAGE5_TOTAL_CHARS = PAGE5_SPEAKER.length + PAGE5_DIALOGUE.length;

interface Page5Props {
  direction: number;
  phase: Page5Phase;
  typedCount: number;
  password: string;
  unlocked: boolean;
  onDogArrived: () => void;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
  onPasswordChange: (value: string) => void;
}

export function Page5({
  direction,
  phase,
  typedCount,
  password,
  unlocked,
  onDogArrived,
  onAdvanceTyping,
  onCompleteTyping,
  onPasswordChange,
}: Page5Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasMatchedRef = useRef<boolean>(
    unlocked || password === PAGE5_TARGET_PASSWORD,
  );

  useEffect(() => {
    if (phase === 'dog_typing') {
      playVoice('dog3');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'dog_typing') return;

    if (typedCount >= PAGE5_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE5_SPEAKER.length;
    const currentChar = isSpeaker
      ? PAGE5_SPEAKER[typedCount]
      : PAGE5_DIALOGUE[typedCount - PAGE5_SPEAKER.length];

    const delay = isSpeaker ? 35 : currentChar === '\n' ? 140 : 114;

    const timer = window.setTimeout(() => {
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const handleInputChange = (raw: string) => {
    const digitsOnly = raw.replace(/\D/g, '').slice(0, 8);
    if (digitsOnly === PAGE5_TARGET_PASSWORD && !wasMatchedRef.current) {
      wasMatchedRef.current = true;
      playSuccessChime();
    } else {
      if (digitsOnly !== password) {
        playKeyTap();
      }
      if (digitsOnly !== PAGE5_TARGET_PASSWORD) {
        wasMatchedRef.current = false;
      }
    }
    onPasswordChange(digitsOnly);
  };

  const showText = phase === 'dog_typing' || phase === 'dog_done';
  const speakerText = showText
    ? PAGE5_SPEAKER.slice(0, Math.min(typedCount, PAGE5_SPEAKER.length))
    : '';

  const bodyCount = showText
    ? Math.max(0, typedCount - PAGE5_SPEAKER.length)
    : 0;

  const partBeforeUnderline = PAGE5_DIALOGUE.slice(
    0,
    Math.min(bodyCount, UNDERLINE_START),
  );
  const partUnderlined =
    bodyCount > UNDERLINE_START
      ? PAGE5_DIALOGUE.slice(
          UNDERLINE_START,
          Math.min(bodyCount, UNDERLINE_END),
        )
      : '';
  const partAfterUnderline =
    bodyCount > UNDERLINE_END
      ? PAGE5_DIALOGUE.slice(UNDERLINE_END, bodyCount)
      : '';

  const shouldSkipDogEnter = phase !== 'dog_entering';
  const showPasswordPrompt = phase === 'dog_done';

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-white px-7 pt-24 pb-28 select-none"
    >
      {/* Dog-fish drops from top and bounces into position */}
      <div className="h-[106px] w-full shrink-0">
        <motion.img
          src="/assets/aistudio/dog_4c578329.png"
          alt="小狗鱼"
          referrerPolicy="no-referrer"
          draggable={false}
          initial={shouldSkipDogEnter ? {y: 0} : {y: -340}}
          animate={
            shouldSkipDogEnter
              ? {y: 0}
              : {y: [-340, 0, -46, 0, -18, 0, -6, 0]}
          }
          transition={
            shouldSkipDogEnter
              ? {duration: 0}
              : {
                  delay: 0.2,
                  duration: 1.25,
                  times: [0, 0.42, 0.58, 0.72, 0.83, 0.91, 0.96, 1],
                  ease: 'easeOut',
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
      <div className="mt-3 min-h-[146px] w-full text-left text-[#0084FF]">
        {showText && (
          <>
            <h2 className="min-h-[36px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h2>
            <p className="mt-4 whitespace-pre-line text-[18px] leading-[1.65] font-normal tracking-[0.03em]">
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

      {/* Password input prompt fading in after text completes */}
      {showPasswordPrompt && (
        <motion.div
          initial={unlocked ? {opacity: 1} : {opacity: 0}}
          animate={{opacity: 1}}
          transition={{duration: 0.9, ease: 'easeOut'}}
          className="mt-12 flex w-full flex-col items-center justify-center text-center text-[#55300D]"
        >
          <p className="text-[28px] leading-snug font-normal tracking-[0.08em]">
            输入密码
          </p>

          <div
            onClick={() => {
              if (!unlocked) {
                playKeyTap();
              }
              inputRef.current?.focus();
            }}
            className="mt-2 inline-flex cursor-text items-center justify-center border-b-2 border-[#55300D] px-1 pb-1"
          >
            <input
              ref={inputRef}
              type="tel"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={8}
              value={unlocked && !password ? PAGE5_TARGET_PASSWORD : password}
              readOnly={unlocked}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="xxxxxxxx"
              aria-label="输入8位数字密码"
              className="w-[178px] bg-transparent text-center text-[24px] leading-none font-normal tracking-[0.12em] text-[#55300D] tabular-nums outline-none placeholder:text-[#55300D] select-text"
            />
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}

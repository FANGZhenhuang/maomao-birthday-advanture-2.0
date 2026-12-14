import {useEffect, useRef} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playKeyTap, playSuccessChime} from '../utils/sound';
import {playVoice} from '../utils/voice';

export type Page7Phase =
  | 'monkey_entering'
  | 'monkey_ready'
  | 'monkey_typing'
  | 'monkey_done';

export const PAGE7_TARGET_PASSWORD = '茅茅开心';

export const PAGE7_SPEAKER = '小猴果：';
export const PAGE7_DIALOGUE = [
  '你找到了吗？',
  '也许我们再用密码试试看能不能得到什么线索！',
].join('\n');

export const PAGE7_TOTAL_CHARS = PAGE7_SPEAKER.length + PAGE7_DIALOGUE.length;

interface Page7Props {
  direction: number;
  phase: Page7Phase;
  typedCount: number;
  password: string;
  unlocked: boolean;
  onMonkeyArrived: () => void;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
  onPasswordChange: (value: string) => void;
}

export function Page7({
  direction,
  phase,
  typedCount,
  password,
  unlocked,
  onMonkeyArrived,
  onAdvanceTyping,
  onCompleteTyping,
  onPasswordChange,
}: Page7Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasMatchedRef = useRef<boolean>(
    unlocked || password.trim() === PAGE7_TARGET_PASSWORD,
  );

  useEffect(() => {
    if (phase === 'monkey_typing') {
      playVoice('monkey3');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'monkey_typing') return;

    if (typedCount >= PAGE7_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE7_SPEAKER.length;
    const currentChar = isSpeaker
      ? PAGE7_SPEAKER[typedCount]
      : PAGE7_DIALOGUE[typedCount - PAGE7_SPEAKER.length];

    const delay = isSpeaker ? 40 : currentChar === '\n' ? 180 : 128;

    const timer = window.setTimeout(() => {
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const handleInputChange = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === PAGE7_TARGET_PASSWORD && !wasMatchedRef.current) {
      wasMatchedRef.current = true;
      playSuccessChime();
    } else {
      if (raw !== password) {
        playKeyTap();
      }
      if (trimmed !== PAGE7_TARGET_PASSWORD) {
        wasMatchedRef.current = false;
      }
    }
    onPasswordChange(raw);
  };

  const showText = phase === 'monkey_typing' || phase === 'monkey_done';
  const speakerText = showText
    ? PAGE7_SPEAKER.slice(0, Math.min(typedCount, PAGE7_SPEAKER.length))
    : '';

  const bodyCount = showText
    ? Math.max(0, typedCount - PAGE7_SPEAKER.length)
    : 0;
  const bodyText = PAGE7_DIALOGUE.slice(0, bodyCount);

  const shouldSkipMonkeyEnter = phase !== 'monkey_entering';
  const showPasswordPrompt = phase === 'monkey_done';

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-white px-7 pt-24 pb-28 select-none will-change-transform"
    >
      {/* 小猴果 drops from top off-screen and bounces into position */}
      <div className="h-[106px] w-full shrink-0">
        <motion.img
          src="/assets/aistudio/monkey_50e45f72.png"
          alt="小猴果"
          referrerPolicy="no-referrer"
          draggable={false}
          initial={shouldSkipMonkeyEnter ? {y: 0} : {y: -340}}
          animate={
            shouldSkipMonkeyEnter
              ? {y: 0}
              : {y: [-340, 0, -44, 0, -16, 0, -6, 0]}
          }
          transition={
            shouldSkipMonkeyEnter
              ? {duration: 0}
              : {
                  delay: 0.2,
                  duration: 1.25,
                  times: [0, 0.42, 0.58, 0.72, 0.83, 0.91, 0.96, 1],
                  ease: 'easeOut',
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
      <div className="mt-3 min-h-[154px] w-full text-left text-[#FF2A92]">
        {showText && (
          <>
            <h2 className="min-h-[36px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h2>
            <p className="mt-4 whitespace-pre-line text-[18px] leading-[1.65] font-normal tracking-[0.03em]">
              {bodyText}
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
          className="mt-10 flex w-full flex-col items-center justify-center text-center text-[#55300D]"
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
            className="mt-2 inline-flex cursor-text items-center justify-center border-b-2 border-[#55300D] px-2 pb-1"
          >
            <input
              ref={inputRef}
              type="text"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              value={unlocked && !password ? PAGE7_TARGET_PASSWORD : password}
              readOnly={unlocked}
              onChange={(e) => handleInputChange(e.target.value)}
              placeholder="xxxx"
              aria-label="输入四个字密码"
              className="w-[152px] bg-transparent text-center text-[24px] leading-none font-normal tracking-[0.16em] text-[#55300D] outline-none placeholder:text-[#55300D] select-text"
            />
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}

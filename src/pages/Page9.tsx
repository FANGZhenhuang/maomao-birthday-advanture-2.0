import {useEffect, useRef} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playKeyTap, playSuccessChime, playTypeTick} from '../utils/sound';
import {playVoice} from '../utils/voice';

export type Page9Phase = 'idle' | 'typing' | 'text_done' | 'password_prompt';

export const PAGE9_TARGET_PASSWORD = '茅茅生日';

export const PAGE9_SPEAKER = '小鼻屎恶魔：';
const PAGE9_SPOKEN_DIALOGUE = [
  '什么！',
  '你真的找到所有礼物了嘛吗？！',
  '啊啊啊不要啊！',
  '我不服！',
  '我还会回来的！',
  '（灰溜溜走掉）',
].join('\n');

export const PAGE9_DIALOGUE = [
  PAGE9_SPOKEN_DIALOGUE,
  '',
  '其实，小鼻屎恶魔还偷偷藏了一个东西，但他忘记了',
].join('\n');

export const PAGE9_TOTAL_CHARS = PAGE9_SPEAKER.length + PAGE9_DIALOGUE.length;

interface Page9Props {
  direction: number;
  phase: Page9Phase;
  typedCount: number;
  password: string;
  unlocked: boolean;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
  onPasswordChange: (value: string) => void;
}

export function Page9({
  direction,
  phase,
  typedCount,
  password,
  unlocked,
  onAdvanceTyping,
  onCompleteTyping,
  onPasswordChange,
}: Page9Props) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wasMatchedRef = useRef<boolean>(
    unlocked || password.trim() === PAGE9_TARGET_PASSWORD,
  );

  useEffect(() => {
    if (phase === 'typing') {
      playVoice('demon2');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'typing') return;

    if (typedCount >= PAGE9_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE9_SPEAKER.length;
    const bodyIndex = typedCount - PAGE9_SPEAKER.length;
    const currentChar = isSpeaker
      ? PAGE9_SPEAKER[typedCount]
      : PAGE9_DIALOGUE[bodyIndex];

    const isNarratorPart =
      !isSpeaker && bodyIndex >= PAGE9_SPOKEN_DIALOGUE.length;

    const delay = isSpeaker
      ? 30
      : isNarratorPart
        ? currentChar === '\n'
          ? 220
          : 55
        : currentChar === '\n'
          ? 120
          : 128;

    const timer = window.setTimeout(() => {
      if (
        isNarratorPart &&
        currentChar &&
        currentChar !== '\n' &&
        typedCount % 2 === 0
      ) {
        playTypeTick(typedCount);
      }
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const handleInputChange = (raw: string) => {
    const trimmed = raw.trim();
    if (trimmed === PAGE9_TARGET_PASSWORD && !wasMatchedRef.current) {
      wasMatchedRef.current = true;
      playSuccessChime();
    } else {
      if (raw !== password) {
        playKeyTap();
      }
      if (trimmed !== PAGE9_TARGET_PASSWORD) {
        wasMatchedRef.current = false;
      }
    }
    onPasswordChange(raw);
  };

  const showText = phase !== 'idle';
  const speakerText = showText
    ? PAGE9_SPEAKER.slice(0, Math.min(typedCount, PAGE9_SPEAKER.length))
    : '';
  const bodyCount = showText
    ? Math.max(0, typedCount - PAGE9_SPEAKER.length)
    : 0;
  const bodyText = PAGE9_DIALOGUE.slice(0, bodyCount);

  const showPasswordPrompt = phase === 'password_prompt';

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-x-hidden overflow-y-auto bg-white px-7 pt-8 pb-32 select-none will-change-transform"
    >
      {/* Upper flight zone for angry demon */}
      <div className="relative h-40 w-full shrink-0">
        <motion.img
          src="/assets/aistudio/angry-demon_b29276af.png"
          alt="生气的小鼻屎恶魔"
          referrerPolicy="no-referrer"
          draggable={false}
          animate={{
            x: [0, 128, 20, 146, 40, 108, 0],
            y: [10, -12, 26, -6, 18, -10, 10],
            rotate: [-7, 9, -11, 8, -9, 6, -7],
          }}
          transition={{
            duration: 4.6,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute top-0 left-0 h-auto w-[152px] object-contain will-change-transform"
        />
      </div>

      {/* Typewriter dialogue */}
      <div className="mt-1 min-h-[256px] w-full text-left text-[#55300D]">
        {showText && (
          <>
            <h2 className="min-h-[36px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h2>
            <p className="mt-3 whitespace-pre-line text-[17px] leading-[1.56] font-normal tracking-[0.02em]">
              {bodyText}
            </p>
          </>
        )}
      </div>

      {/* Password prompt fading in on second button tap */}
      {showPasswordPrompt && (
        <motion.div
          initial={unlocked ? {opacity: 1} : {opacity: 0}}
          animate={{opacity: 1}}
          transition={{duration: 0.9, ease: 'easeOut'}}
          className="mt-5 flex w-full flex-col items-center justify-center text-center text-[#55300D]"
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
              value={unlocked && !password ? PAGE9_TARGET_PASSWORD : password}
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

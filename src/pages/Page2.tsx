import {useEffect} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playVoice} from '../utils/voice';

export type Page2Phase = 'idle' | 'typing' | 'done';

interface Page2Props {
  direction: number;
  phase: Page2Phase;
  typedCount: number;
  onAdvanceTyping: () => void;
  onCompleteTyping: () => void;
}

export const PAGE2_SPEAKER = '小鼻屎恶魔：';
export const PAGE2_DIALOGUE = [
  '小勇士，',
  '欢迎你的加入啊！',
  '哈哈哈哈（邪恶的吱吱笑）',
  '你的礼物都去哪里啦？',
  '哈哈哈哈',
  '都被我藏起来啦哈哈哈哈！',
  '我是不会被发现任何蛛丝马迹的',
  '你绝对找不到你的礼物们！',
  '哈哈哈哈（扬长而去）',
].join('\n');

export const PAGE2_TOTAL_CHARS =
  PAGE2_SPEAKER.length + PAGE2_DIALOGUE.length;

export function Page2({
  direction,
  phase,
  typedCount,
  onAdvanceTyping,
  onCompleteTyping,
}: Page2Props) {
  useEffect(() => {
    if (phase === 'typing') {
      playVoice('demon1');
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== 'typing') return;

    if (typedCount >= PAGE2_TOTAL_CHARS) {
      onCompleteTyping();
      return;
    }

    const isSpeaker = typedCount < PAGE2_SPEAKER.length;
    const currentChar = isSpeaker
      ? PAGE2_SPEAKER[typedCount]
      : PAGE2_DIALOGUE[typedCount - PAGE2_SPEAKER.length];

    const delay = isSpeaker ? 32 : currentChar === '\n' ? 120 : 102;

    const timer = window.setTimeout(() => {
      onAdvanceTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, typedCount, onAdvanceTyping, onCompleteTyping]);

  const speakerText =
    phase === 'idle'
      ? ''
      : PAGE2_SPEAKER.slice(0, Math.min(typedCount, PAGE2_SPEAKER.length));

  const bodyText =
    typedCount > PAGE2_SPEAKER.length
      ? PAGE2_DIALOGUE.slice(0, typedCount - PAGE2_SPEAKER.length)
      : '';

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col overflow-y-auto bg-white px-7 pt-10 pb-36 select-none will-change-transform"
    >
      {/* Upper flight zone for demon */}
      <div className="relative h-44 w-full shrink-0">
        <motion.img
          src="/assets/aistudio/demon_a5917e25.png"
          alt="小鼻屎恶魔"
          referrerPolicy="no-referrer"
          draggable={false}
          animate={{
            x: [0, 118, 28, 136, 52, 0],
            y: [16, -10, 32, 6, -14, 16],
            rotate: [-4, 7, -8, 5, -3, -4],
          }}
          transition={{
            duration: 6.8,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute top-0 left-0 h-auto w-[152px] object-contain will-change-transform"
        />
      </div>

      {/* Middle-lower zone: green flashing dashed gift on right + typewriter dialogue on left */}
      <div className="relative mt-2 w-full flex-1">
        <motion.img
          src="/assets/aistudio/gift_79183edb.png"
          alt="绿色礼物"
          referrerPolicy="no-referrer"
          draggable={false}
          animate={{
            opacity: [1, 0.08, 1],
          }}
          transition={{
            duration: 0.72,
            repeat: Infinity,
            ease: 'easeInOut',
          }}
          className="pointer-events-none absolute -top-8 right-0 h-auto w-[108px] object-contain will-change-[opacity]"
        />

        {phase !== 'idle' && (
          <div className="relative z-10 pt-8 text-left text-[#55300D]">
            <h1 className="min-h-[38px] text-[25px] leading-snug font-normal tracking-[0.04em]">
              {speakerText}
            </h1>
            <p className="mt-4 whitespace-pre-line text-[18px] leading-[1.6] font-normal tracking-[0.03em]">
              {bodyText}
            </p>
          </div>
        )}
      </div>
    </motion.section>
  );
}

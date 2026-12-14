import {useEffect, useRef} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playOptionSelect, playTypeTick} from '../utils/sound';
import {playVoice} from '../utils/voice';

export type Page8Phase =
  | 'intro_typing'
  | 'monkey1_entering'
  | 'monkey1_typing'
  | 'dog_entering'
  | 'dog_typing'
  | 'monkey2_entering'
  | 'monkey2_typing'
  | 'awaiting_options'
  | 'options_ready';

const PHASE_ORDER: Page8Phase[] = [
  'intro_typing',
  'monkey1_entering',
  'monkey1_typing',
  'dog_entering',
  'dog_typing',
  'monkey2_entering',
  'monkey2_typing',
  'awaiting_options',
  'options_ready',
];

export const PAGE8_INTRO_TEXT = [
  '最终，小狗鱼和小猴果根据密码和线索，',
  '知道了礼物藏在下面十个位置中的一个。',
  '不过，两个小东西最后收集到的信息不一样：',
  '小猴果知道礼物藏在哪个房间，但不知道具体位置。',
  '小狗鱼知道礼物藏在哪一类具体位置，但不知道是哪个房间。',
  '他们开始交谈：',
].join('\n');

export const PAGE8_MONKEY1_TEXT =
  '小猴果：我不知道礼物具体在哪里，但我确定你也不知道。';
export const PAGE8_DOG_TEXT =
  '小狗鱼：一开始我确实不知道，但听了你的话之后，我现在知道了。';
export const PAGE8_MONKEY2_TEXT =
  '小猴果：既然如此，那我现在也知道礼物在哪里了。';

export const PAGE8_OPTIONS = [
  '客厅-衣架',
  '厨房-储物柜',
  '阳台-衣架',
  '卧室-抽屉',
  '阳台-柜子',
  '厨房-灶台',
  '客厅-抽屉',
  '客厅-储物柜',
  '卧室-柜子',
  '阳台-花架',
] as const;

export const PAGE8_CORRECT_OPTION = '卧室-柜子';

interface Page8Props {
  direction: number;
  phase: Page8Phase;
  introTypedCount: number;
  monkey1TypedCount: number;
  dogTypedCount: number;
  monkey2TypedCount: number;
  selectedOption: string | null;
  onAdvanceIntroTyping: () => void;
  onCompleteIntroTyping: () => void;
  onMonkey1Arrived: () => void;
  onAdvanceMonkey1Typing: () => void;
  onCompleteMonkey1Typing: () => void;
  onDogArrived: () => void;
  onAdvanceDogTyping: () => void;
  onCompleteDogTyping: () => void;
  onMonkey2Arrived: () => void;
  onAdvanceMonkey2Typing: () => void;
  onCompleteMonkey2Typing: () => void;
  onSelectOption: (option: string) => void;
}

export function Page8({
  direction,
  phase,
  introTypedCount,
  monkey1TypedCount,
  dogTypedCount,
  monkey2TypedCount,
  selectedOption,
  onAdvanceIntroTyping,
  onCompleteIntroTyping,
  onMonkey1Arrived,
  onAdvanceMonkey1Typing,
  onCompleteMonkey1Typing,
  onDogArrived,
  onAdvanceDogTyping,
  onCompleteDogTyping,
  onMonkey2Arrived,
  onAdvanceMonkey2Typing,
  onCompleteMonkey2Typing,
  onSelectOption,
}: Page8Props) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const phaseIndex = PHASE_ORDER.indexOf(phase);
  const reached = (target: Page8Phase) =>
    phaseIndex >= PHASE_ORDER.indexOf(target);

  // Voiceover triggers when each character starts speaking
  useEffect(() => {
    if (phase === 'monkey1_typing') {
      playVoice('monkey4');
    } else if (phase === 'dog_typing') {
      playVoice('dog4');
    } else if (phase === 'monkey2_typing') {
      playVoice('monkey5');
    }
  }, [phase]);

  // Intro typewriter
  useEffect(() => {
    if (phase !== 'intro_typing') return;

    if (introTypedCount >= PAGE8_INTRO_TEXT.length) {
      onCompleteIntroTyping();
      return;
    }

    const ch = PAGE8_INTRO_TEXT[introTypedCount];
    const delay = ch === '\n' ? 90 : 30;
    const timer = window.setTimeout(() => {
      if (ch && ch !== '\n' && introTypedCount % 3 === 0) {
        playTypeTick(introTypedCount);
      }
      onAdvanceIntroTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, introTypedCount, onAdvanceIntroTyping, onCompleteIntroTyping]);

  // Monkey 1 typewriter (synced to monkey4: ~3.50s)
  useEffect(() => {
    if (phase !== 'monkey1_typing') return;

    if (monkey1TypedCount >= PAGE8_MONKEY1_TEXT.length) {
      onCompleteMonkey1Typing();
      return;
    }

    const delay = monkey1TypedCount < 4 ? 35 : 160;
    const timer = window.setTimeout(() => {
      onAdvanceMonkey1Typing();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    phase,
    monkey1TypedCount,
    onAdvanceMonkey1Typing,
    onCompleteMonkey1Typing,
  ]);

  // Dog-fish typewriter (synced to dog4: ~3.21s)
  useEffect(() => {
    if (phase !== 'dog_typing') return;

    if (dogTypedCount >= PAGE8_DOG_TEXT.length) {
      onCompleteDogTyping();
      return;
    }

    const delay = dogTypedCount < 4 ? 30 : 115;
    const timer = window.setTimeout(() => {
      onAdvanceDogTyping();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [phase, dogTypedCount, onAdvanceDogTyping, onCompleteDogTyping]);

  // Monkey 2 typewriter (synced to monkey5: ~3.03s)
  useEffect(() => {
    if (phase !== 'monkey2_typing') return;

    if (monkey2TypedCount >= PAGE8_MONKEY2_TEXT.length) {
      onCompleteMonkey2Typing();
      return;
    }

    const delay = monkey2TypedCount < 4 ? 40 : 148;
    const timer = window.setTimeout(() => {
      onAdvanceMonkey2Typing();
    }, delay);

    return () => window.clearTimeout(timer);
  }, [
    phase,
    monkey2TypedCount,
    onAdvanceMonkey2Typing,
    onCompleteMonkey2Typing,
  ]);

  // Gently scroll downward when the 10-button grid appears so all options are easy to see & tap
  useEffect(() => {
    if (phase !== 'options_ready') return;
    const timer = window.setTimeout(() => {
      const container = sectionRef.current;
      if (container && container.scrollHeight > container.clientHeight) {
        container.scrollTo({
          top: container.scrollHeight - container.clientHeight,
          behavior: 'smooth',
        });
      }
    }, 240);
    return () => window.clearTimeout(timer);
  }, [phase]);

  const introText = PAGE8_INTRO_TEXT.slice(0, introTypedCount);
  const monkey1Text = reached('monkey1_typing')
    ? PAGE8_MONKEY1_TEXT.slice(0, monkey1TypedCount)
    : '';
  const dogText = reached('dog_typing')
    ? PAGE8_DOG_TEXT.slice(0, dogTypedCount)
    : '';
  const monkey2Text = reached('monkey2_typing')
    ? PAGE8_MONKEY2_TEXT.slice(0, monkey2TypedCount)
    : '';

  const skipMonkey1Enter = phaseIndex > PHASE_ORDER.indexOf('monkey1_entering');
  const skipDogEnter = phaseIndex > PHASE_ORDER.indexOf('dog_entering');
  const skipMonkey2Enter = phaseIndex > PHASE_ORDER.indexOf('monkey2_entering');

  return (
    <motion.section
      ref={sectionRef}
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 block h-full w-full touch-pan-y overflow-x-hidden overflow-y-auto overscroll-y-contain bg-white px-5 pt-6 pb-36 select-none will-change-transform"
    >
      {/* Intro block with top-right circled number 3 floated cleanly to prevent overlap */}
      <div className="flow-root w-full text-left text-[#55300D]">
        <div
          aria-hidden="true"
          className="float-right mb-1.5 ml-3 flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-[#FF2A92] text-[22px] leading-none font-normal text-[#FF2A92]"
        >
          3
        </div>
        <p className="whitespace-pre-line text-[12.5px] leading-[1.55] font-normal tracking-[0.01em]">
          {introText}
        </p>
      </div>

      {/* Dialogue 1: 小猴果 rolls in from left to right */}
      {reached('monkey1_entering') && (
        <motion.div
          initial={skipMonkey1Enter ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.3, ease: 'easeOut'}}
          className="mt-3.5 w-full"
        >
          <div className="flex w-full items-center py-1.5">
            <motion.img
              src="/assets/aistudio/monkey_50e45f72.png"
              alt="小猴果"
              referrerPolicy="no-referrer"
              draggable={false}
              initial={
                skipMonkey1Enter ? {x: 0, rotate: 0} : {x: -120, rotate: -540}
              }
              animate={{x: 0, rotate: 0}}
              transition={
                skipMonkey1Enter
                  ? {duration: 0}
                  : {duration: 0.78, ease: [0.22, 1, 0.36, 1]}
              }
              onAnimationComplete={() => {
                if (phase === 'monkey1_entering') {
                  onMonkey1Arrived();
                }
              }}
              className="pointer-events-none block h-auto w-[60px] object-contain"
            />
          </div>
          {reached('monkey1_typing') && (
            <p className="mt-1 text-left text-[14.5px] leading-[1.5] font-normal tracking-[0.02em] text-[#FF2A92]">
              {monkey1Text}
            </p>
          )}
        </motion.div>
      )}

      {/* Dialogue 2: 小狗鱼 swims in from left to right */}
      {reached('dog_entering') && (
        <motion.div
          initial={skipDogEnter ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.3, ease: 'easeOut'}}
          className="mt-3 w-full"
        >
          <div className="flex w-full items-center py-2">
            <motion.img
              src="/assets/aistudio/dog_4c578329.png"
              alt="小狗鱼"
              referrerPolicy="no-referrer"
              draggable={false}
              initial={
                skipDogEnter
                  ? {x: 0, y: 0, rotate: 0}
                  : {x: -120, y: 0, rotate: 0}
              }
              animate={
                skipDogEnter
                  ? {x: 0, y: 0, rotate: 0}
                  : {
                      x: 0,
                      y: [0, -6, 4, -4, 2, 0],
                      rotate: [0, -4, 4, -3, 2, 0],
                    }
              }
              transition={
                skipDogEnter
                  ? {duration: 0}
                  : {
                      x: {duration: 0.85, ease: [0.22, 1, 0.36, 1]},
                      y: {duration: 0.85, ease: 'easeInOut'},
                      rotate: {duration: 0.85, ease: 'easeInOut'},
                    }
              }
              onAnimationComplete={() => {
                if (phase === 'dog_entering') {
                  onDogArrived();
                }
              }}
              className="pointer-events-none block h-auto w-[62px] object-contain"
            />
          </div>
          {reached('dog_typing') && (
            <p className="mt-1 text-left text-[14.5px] leading-[1.5] font-normal tracking-[0.02em] text-[#0084FF]">
              {dogText}
            </p>
          )}
        </motion.div>
      )}

      {/* Dialogue 3: second 小猴果 fades in */}
      {reached('monkey2_entering') && (
        <motion.div
          initial={skipMonkey2Enter ? false : {opacity: 0, y: 8}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.3, ease: 'easeOut'}}
          className="mt-3 w-full"
        >
          <div className="flex w-full items-center py-1.5">
            <motion.img
              src="/assets/aistudio/monkey_50e45f72.png"
              alt="小猴果"
              referrerPolicy="no-referrer"
              draggable={false}
              initial={skipMonkey2Enter ? {opacity: 1} : {opacity: 0}}
              animate={{opacity: 1}}
              transition={
                skipMonkey2Enter
                  ? {duration: 0}
                  : {duration: 0.65, ease: 'easeOut'}
              }
              onAnimationComplete={() => {
                if (phase === 'monkey2_entering') {
                  onMonkey2Arrived();
                }
              }}
              className="pointer-events-none block h-auto w-[60px] object-contain"
            />
          </div>
          {reached('monkey2_typing') && (
            <p className="mt-1 text-left text-[14.5px] leading-[1.5] font-normal tracking-[0.02em] text-[#FF2A92]">
              {monkey2Text}
            </p>
          )}
        </motion.div>
      )}

      {/* 10 option buttons smoothly unfolding downward after clicking the pink button */}
      {phase === 'options_ready' && (
        <motion.div
          initial={{opacity: 0, y: 12}}
          animate={{opacity: 1, y: 0}}
          transition={{duration: 0.42, ease: [0.22, 1, 0.36, 1]}}
          className="mt-4 w-full"
        >
          <div className="grid w-full grid-cols-2 gap-x-3.5 gap-y-2.5 pt-1 pb-2">
            {PAGE8_OPTIONS.map((option, idx) => {
              const isSelected = selectedOption === option;
              return (
                <motion.button
                  key={option}
                  type="button"
                  initial={{opacity: 0, y: 8}}
                  animate={{opacity: 1, y: 0}}
                  transition={{
                    duration: 0.3,
                    delay: idx * 0.03,
                    ease: 'easeOut',
                  }}
                  onClick={() => {
                    playOptionSelect();
                    onSelectOption(option);
                  }}
                  aria-pressed={isSelected}
                  className={`flex min-h-[42px] cursor-pointer items-center justify-center border-[2.5px] border-[#55300D] px-2 text-[15px] leading-none font-normal tracking-[0.03em] transition-colors duration-150 touch-manipulation ${
                    isSelected
                      ? 'bg-[#55300D] text-white'
                      : 'bg-white text-[#55300D]'
                  }`}
                >
                  {option}
                </motion.button>
              );
            })}
          </div>
        </motion.div>
      )}
    </motion.section>
  );
}

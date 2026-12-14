import {useEffect, useRef, useState} from 'react';
import {motion} from 'motion/react';
import {FallingEmojiBackground} from '../components/FallingEmojiBackground';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';

interface Page10Props {
  direction: number;
}

const HOP_DIRECTIONS: ReadonlyArray<-1 | 1> = [-1, 1, 1, -1];
const HOP_DURATION_MS = 360;
const CHAR_WIDTH = 114;
const EDGE_MARGIN = 6;
const MIN_CHAR_GAP = 4;
const BASE_SIDE_OFFSET = 24;

interface CharHopState {
  x: number;
  hopKey: number;
  isHopping: boolean;
}

export function Page10({direction}: Page10Props) {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const stageWidthRef = useRef<number>(380);

  const [dogState, setDogState] = useState<CharHopState>({
    x: BASE_SIDE_OFFSET,
    hopKey: 0,
    isHopping: false,
  });
  const [monkeyState, setMonkeyState] = useState<CharHopState>({
    x: 380 - BASE_SIDE_OFFSET - CHAR_WIDTH,
    hopKey: 0,
    isHopping: false,
  });

  // Live target positions in shared [0, stageWidth - CHAR_WIDTH] space
  const dogPosRef = useRef<number>(BASE_SIDE_OFFSET);
  const monkeyPosRef = useRef<number>(380 - BASE_SIDE_OFFSET - CHAR_WIDTH);
  const hasHoppedRef = useRef<boolean>(false);

  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const syncWidth = () => {
      const w = el.clientWidth;
      if (w <= 0) return;
      stageWidthRef.current = w;

      const maxPos = Math.max(EDGE_MARGIN, w - CHAR_WIDTH - EDGE_MARGIN);
      if (!hasHoppedRef.current) {
        const initialMonkey = Math.max(
          BASE_SIDE_OFFSET + CHAR_WIDTH + MIN_CHAR_GAP,
          w - BASE_SIDE_OFFSET - CHAR_WIDTH,
        );
        monkeyPosRef.current = Math.min(initialMonkey, maxPos);
        setMonkeyState((prev) => ({...prev, x: monkeyPosRef.current}));
      } else {
        // Clamp both cleanly if viewport resizes mid-session
        const clampedMonkey = Math.min(monkeyPosRef.current, maxPos);
        const clampedDog = Math.min(
          dogPosRef.current,
          Math.max(EDGE_MARGIN, clampedMonkey - CHAR_WIDTH - MIN_CHAR_GAP),
        );
        monkeyPosRef.current = clampedMonkey;
        dogPosRef.current = clampedDog;
        setDogState((prev) => ({...prev, x: clampedDog}));
        setMonkeyState((prev) => ({...prev, x: clampedMonkey}));
      }
    };

    syncWidth();

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(syncWidth)
        : null;
    observer?.observe(el);
    window.addEventListener('resize', syncWidth);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', syncWidth);
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timers: number[] = [];

    let dogStep = 0;
    let monkeyStep = 0;
    let dogBounceDir: -1 | 1 | null = null;
    let monkeyBounceDir: -1 | 1 | null = null;

    const scheduleDogHop = (delay: number) => {
      const id = window.setTimeout(() => {
        if (cancelled) return;
        hasHoppedRef.current = true;

        const w = stageWidthRef.current;
        const minX = EDGE_MARGIN;
        const maxAgainstMonkey = Math.max(
          minX,
          monkeyPosRef.current - CHAR_WIDTH - MIN_CHAR_GAP,
        );
        const maxX = Math.min(w - CHAR_WIDTH - EDGE_MARGIN, maxAgainstMonkey);

        let dir: -1 | 1 =
          dogBounceDir ?? HOP_DIRECTIONS[dogStep % HOP_DIRECTIONS.length];
        dogBounceDir = null;
        dogStep += 1;

        const cur = dogPosRef.current;
        // If already up against wall or monkey in chosen direction, bounce immediately
        if (dir === -1 && cur <= minX + 3) {
          dir = 1;
        } else if (dir === 1 && cur >= maxX - 3) {
          dir = -1;
        }

        const distance = 18 + Math.random() * 28;
        let nextX = cur + dir * distance;

        if (nextX <= minX) {
          nextX = minX;
          dogBounceDir = 1; // Hit left wall -> next hop goes right
        } else if (nextX >= maxX) {
          nextX = maxX;
          dogBounceDir = -1; // Hit monkey or right limit -> next hop goes left
        }

        dogPosRef.current = nextX;
        setDogState((prev) => ({
          x: nextX,
          hopKey: prev.hopKey + 1,
          isHopping: true,
        }));

        const landId = window.setTimeout(() => {
          if (cancelled) return;
          setDogState((prev) => ({...prev, isHopping: false}));
          const pause = 340 + Math.random() * 220;
          scheduleDogHop(pause);
        }, HOP_DURATION_MS);
        timers.push(landId);
      }, delay);
      timers.push(id);
    };

    const scheduleMonkeyHop = (delay: number) => {
      const id = window.setTimeout(() => {
        if (cancelled) return;
        hasHoppedRef.current = true;

        const w = stageWidthRef.current;
        const maxX = Math.max(EDGE_MARGIN, w - CHAR_WIDTH - EDGE_MARGIN);
        const minAgainstDog = Math.min(
          maxX,
          dogPosRef.current + CHAR_WIDTH + MIN_CHAR_GAP,
        );
        const minX = Math.max(EDGE_MARGIN, minAgainstDog);

        let dir: -1 | 1 =
          monkeyBounceDir ??
          HOP_DIRECTIONS[monkeyStep % HOP_DIRECTIONS.length];
        monkeyBounceDir = null;
        monkeyStep += 1;

        const cur = monkeyPosRef.current;
        // If already up against dog or right wall in chosen direction, bounce immediately
        if (dir === -1 && cur <= minX + 3) {
          dir = 1;
        } else if (dir === 1 && cur >= maxX - 3) {
          dir = -1;
        }

        const distance = 18 + Math.random() * 28;
        let nextX = cur + dir * distance;

        if (nextX <= minX) {
          nextX = minX;
          monkeyBounceDir = 1; // Hit dog or left limit -> next hop goes right
        } else if (nextX >= maxX) {
          nextX = maxX;
          monkeyBounceDir = -1; // Hit right wall -> next hop goes left
        }

        monkeyPosRef.current = nextX;
        setMonkeyState((prev) => ({
          x: nextX,
          hopKey: prev.hopKey + 1,
          isHopping: true,
        }));

        const landId = window.setTimeout(() => {
          if (cancelled) return;
          setMonkeyState((prev) => ({...prev, isHopping: false}));
          const pause = 360 + Math.random() * 220;
          scheduleMonkeyHop(pause);
        }, HOP_DURATION_MS);
        timers.push(landId);
      }, delay);
      timers.push(id);
    };

    scheduleDogHop(420);
    scheduleMonkeyHop(620);

    return () => {
      cancelled = true;
      for (const id of timers) {
        window.clearTimeout(id);
      }
    };
  }, []);

  return (
    <motion.section
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 flex min-h-dvh w-full flex-col items-center justify-between overflow-x-hidden overflow-y-auto bg-white pt-16 pb-32 select-none will-change-transform"
    >
      {/* Continuous falling emoji confetti background */}
      <FallingEmojiBackground />

      {/* Top END heading */}
      <div className="relative z-10 flex flex-col items-center text-center text-[#FF2A92]">
        <p className="pl-[0.35em] text-[26px] leading-[1.35] font-normal tracking-[0.35em]">
          END
        </p>
        <p className="mt-1 text-[27px] leading-[1.35] font-normal tracking-[0.08em]">
          我们赢啦
        </p>
        <p className="mt-1 pl-[0.28em] text-[26px] leading-[1.35] font-normal tracking-[0.28em]">
          ！！！
        </p>
      </div>

      {/* Center birthday cake + non-overlapping jumping happy dog-fish & happy monkey */}
      <div
        ref={stageRef}
        className="relative z-10 mt-6 flex h-[220px] w-full items-center justify-center"
      >
        <img
          src="/assets/aistudio/cake_1f51f4e2.png"
          alt="生日蛋糕"
          referrerPolicy="no-referrer"
          draggable={false}
          className="pointer-events-none relative z-10 -mt-6 h-auto w-[154px] object-contain"
        />

        {/* Happy dog-fish on left */}
        <motion.div
          initial={false}
          animate={{x: dogState.x}}
          transition={{
            duration: HOP_DURATION_MS / 1000,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute bottom-3 left-0 z-20 will-change-transform backface-hidden"
        >
          <motion.img
            src="/assets/aistudio/happy-dog_62ea6ecc.png"
            alt="开心的小狗鱼"
            referrerPolicy="no-referrer"
            draggable={false}
            initial={false}
            animate={dogState.isHopping ? {y: [0, -28, 0]} : {y: 0}}
            transition={
              dogState.isHopping
                ? {
                    duration: HOP_DURATION_MS / 1000,
                    times: [0, 0.45, 1],
                    ease: 'easeInOut',
                  }
                : {duration: 0.06}
            }
            className="block h-auto w-[114px] object-contain will-change-transform backface-hidden"
          />
        </motion.div>

        {/* Happy monkey on right */}
        <motion.div
          initial={false}
          animate={{x: monkeyState.x}}
          transition={{
            duration: HOP_DURATION_MS / 1000,
            ease: [0.22, 1, 0.36, 1],
          }}
          className="pointer-events-none absolute bottom-3 left-0 z-20 will-change-transform backface-hidden"
        >
          <motion.img
            src="/assets/aistudio/happy-monkey_3049413e.png"
            alt="开心的小猴果"
            referrerPolicy="no-referrer"
            draggable={false}
            initial={false}
            animate={monkeyState.isHopping ? {y: [0, -28, 0]} : {y: 0}}
            transition={
              monkeyState.isHopping
                ? {
                    duration: HOP_DURATION_MS / 1000,
                    times: [0, 0.45, 1],
                    ease: 'easeInOut',
                  }
                : {duration: 0.06}
            }
            className="block h-auto w-[114px] object-contain will-change-transform backface-hidden"
          />
        </motion.div>
      </div>

      {/* Bottom birthday wish */}
      <div className="relative z-10 mt-3 flex flex-col items-center px-4 text-center text-[#FF2A92]">
        <p className="text-[26px] leading-[1.45] font-normal tracking-[0.06em]">
          茅茅宝宝生日快乐
        </p>
        <p className="text-[26px] leading-[1.3] font-normal">！</p>
      </div>
    </motion.section>
  );
}

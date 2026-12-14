import {
  type MouseEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {AnimatePresence, MotionConfig} from 'motion/react';
import {
  EmojiBurstOverlay,
  type EmojiBurstTrigger,
} from './components/EmojiBurstOverlay';
import {PinkArrowButton} from './components/PinkArrowButton';
import {Page1} from './pages/Page1';
import {Page2, type Page2Phase} from './pages/Page2';
import {Page3, type Page3Phase} from './pages/Page3';
import {Page4, type Page4Phase} from './pages/Page4';
import {
  PAGE5_TARGET_PASSWORD,
  Page5,
  type Page5Phase,
} from './pages/Page5';
import {Page6, type Page6Phase} from './pages/Page6';
import {PageFlashlight} from './pages/PageFlashlight';
import {
  PAGE7_TARGET_PASSWORD,
  Page7,
  type Page7Phase,
} from './pages/Page7';
import {
  PAGE8_CORRECT_OPTION,
  Page8,
  type Page8Phase,
} from './pages/Page8';
import {
  PAGE9_TARGET_PASSWORD,
  Page9,
  type Page9Phase,
} from './pages/Page9';
import {Page10} from './pages/Page10';
import {
  getBgmTrackForPage,
  preloadAllBgm,
  setBgmTrack,
  stopAllBgm,
  unlockBgmPlayback,
} from './utils/bgm';
import {
  playRejectBuzz,
  playStartChime,
  playSuccessChime,
  playSwipeBack,
  playTapPop,
} from './utils/sound';
import {preloadAllVoices, stopVoice} from './utils/voice';

interface SwipeStart {
  x: number;
  y: number;
  time: number;
}

const PRELOAD_ASSETS = [
  '/assets/aistudio/demon_a5917e25.png',
  '/assets/aistudio/gift_79183edb.png',
  '/assets/aistudio/monkey_50e45f72.png',
  '/assets/aistudio/dog_4c578329.png',
  '/assets/aistudio/light_7c21faa8.png',
  '/assets/aistudio/1-11_a78c6cbd.png',
  '/assets/aistudio/angry-demon_b29276af.png',
  '/assets/aistudio/cake_1f51f4e2.png',
  '/assets/aistudio/happy-dog_62ea6ecc.png',
  '/assets/aistudio/happy-monkey_3049413e.png',
];

export default function App() {
  // Ordered flow: 1..6 -> 7(Flashlight) -> 8(Page7) -> 9(Page8) -> 10(Page9) -> 11(Page10)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [direction, setDirection] = useState<number>(1);
  const [emojiBurst, setEmojiBurst] = useState<EmojiBurstTrigger | null>(null);

  // Page 2 state
  const [page2Phase, setPage2Phase] = useState<Page2Phase>('idle');
  const [page2TypedCount, setPage2TypedCount] = useState<number>(0);

  // Page 3 state
  const [page3Phase, setPage3Phase] = useState<Page3Phase>('monkey_entering');
  const [monkeyTypedCount, setMonkeyTypedCount] = useState<number>(0);
  const [dogTypedCount, setDogTypedCount] = useState<number>(0);

  // Page 4 state
  const [page4Phase, setPage4Phase] = useState<Page4Phase>('dog_entering');
  const [page4TypedCount, setPage4TypedCount] = useState<number>(0);

  // Page 5 state
  const [page5Phase, setPage5Phase] = useState<Page5Phase>('dog_entering');
  const [page5TypedCount, setPage5TypedCount] = useState<number>(0);
  const [page5Password, setPage5Password] = useState<string>('');
  const [page5Unlocked, setPage5Unlocked] = useState<boolean>(false);

  // Page 6 state
  const [page6Phase, setPage6Phase] = useState<Page6Phase>('monkey_entering');
  const [page6TypedCount, setPage6TypedCount] = useState<number>(0);

  // Step 7 (Flashlight page) state
  const [flashlightOn, setFlashlightOn] = useState<boolean>(false);
  const [flashlightPos, setFlashlightPos] = useState<{
    x: number;
    y: number;
  } | null>(null);

  // Step 8 (Page7 component) state
  const [page7Phase, setPage7Phase] = useState<Page7Phase>('monkey_entering');
  const [page7TypedCount, setPage7TypedCount] = useState<number>(0);
  const [page7Password, setPage7Password] = useState<string>('');
  const [page7Unlocked, setPage7Unlocked] = useState<boolean>(false);

  // Step 9 (Page8 component) state
  const [page8Phase, setPage8Phase] = useState<Page8Phase>('intro_typing');
  const [page8IntroTypedCount, setPage8IntroTypedCount] = useState<number>(0);
  const [page8Monkey1TypedCount, setPage8Monkey1TypedCount] =
    useState<number>(0);
  const [page8DogTypedCount, setPage8DogTypedCount] = useState<number>(0);
  const [page8Monkey2TypedCount, setPage8Monkey2TypedCount] =
    useState<number>(0);
  const [page8SelectedOption, setPage8SelectedOption] = useState<string | null>(
    null,
  );
  const [page8ShakeKey, setPage8ShakeKey] = useState<number>(0);

  // Step 10 (Page9 component) state
  const [page9Phase, setPage9Phase] = useState<Page9Phase>('idle');
  const [page9TypedCount, setPage9TypedCount] = useState<number>(0);
  const [page9Password, setPage9Password] = useState<string>('');
  const [page9Unlocked, setPage9Unlocked] = useState<boolean>(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const swipeStartRef = useRef<SwipeStart | null>(null);
  const burstIdRef = useRef<number>(0);

  // Preload & pre-decode PNG sprites and BGM tracks on mount so slides & audio never stutter
  useEffect(() => {
    for (const src of PRELOAD_ASSETS) {
      const img = new Image();
      img.src = src;
      if (typeof img.decode === 'function') {
        void img.decode().catch(() => {});
      }
    }

    preloadAllBgm();
    preloadAllVoices();

    const handleFirstGesture = () => {
      unlockBgmPlayback();
    };
    window.addEventListener('pointerdown', handleFirstGesture, {
      capture: true,
      passive: true,
    });
    window.addEventListener('keydown', handleFirstGesture, {
      capture: true,
      passive: true,
    });

    return () => {
      window.removeEventListener('pointerdown', handleFirstGesture, {
        capture: true,
      });
      window.removeEventListener('keydown', handleFirstGesture, {
        capture: true,
      });
      stopVoice();
      stopAllBgm();
    };
  }, []);

  // Keep background music synced to the current page and halt any previous page's voiceover
  useLayoutEffect(() => {
    stopVoice();
    setBgmTrack(getBgmTrackForPage(currentPage));
  }, [currentPage]);

  const triggerBurstAtButton = (
    e: MouseEvent<HTMLButtonElement>,
    emojis: string[],
    count = 26,
  ) => {
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!stageRect) return;

    let x = e.clientX - stageRect.left;
    let y = e.clientY - stageRect.top;

    if (e.clientX === 0 && e.clientY === 0) {
      const btnRect = e.currentTarget.getBoundingClientRect();
      x = btnRect.left + btnRect.width / 2 - stageRect.left;
      y = btnRect.top + btnRect.height / 2 - stageRect.top;
    }

    burstIdRef.current += 1;
    setEmojiBurst({
      id: burstIdRef.current,
      x,
      y,
      emojis,
      count,
    });
  };

  // Page 2 callbacks
  const handleAdvancePage2Typing = useCallback(() => {
    setPage2TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage2Typing = useCallback(() => {
    setPage2Phase('done');
  }, []);

  // Page 3 callbacks
  const handleMonkeyArrived = useCallback(() => {
    setPage3Phase((prev) => (prev === 'monkey_entering' ? 'monkey_ready' : prev));
  }, []);

  const handleAdvanceMonkeyTyping = useCallback(() => {
    setMonkeyTypedCount((prev) => prev + 1);
  }, []);

  const handleCompleteMonkeyTyping = useCallback(() => {
    setPage3Phase('monkey_done');
  }, []);

  const handleDogArrived = useCallback(() => {
    setPage3Phase((prev) => (prev === 'dog_entering' ? 'dog_ready' : prev));
  }, []);

  const handleAdvanceDogTyping = useCallback(() => {
    setDogTypedCount((prev) => prev + 1);
  }, []);

  const handleCompleteDogTyping = useCallback(() => {
    setPage3Phase('dog_done');
  }, []);

  // Page 4 callbacks
  const handlePage4DogArrived = useCallback(() => {
    setPage4Phase((prev) => (prev === 'dog_entering' ? 'dog_ready' : prev));
  }, []);

  const handleAdvancePage4Typing = useCallback(() => {
    setPage4TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage4Typing = useCallback(() => {
    setPage4Phase('dog_done');
  }, []);

  // Page 5 callbacks
  const handlePage5DogArrived = useCallback(() => {
    setPage5Phase((prev) => (prev === 'dog_entering' ? 'dog_ready' : prev));
  }, []);

  const handleAdvancePage5Typing = useCallback(() => {
    setPage5TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage5Typing = useCallback(() => {
    setPage5Phase('dog_done');
  }, []);

  // Page 6 callbacks
  const handlePage6MonkeyArrived = useCallback(() => {
    setPage6Phase((prev) =>
      prev === 'monkey_entering' ? 'monkey_ready' : prev,
    );
  }, []);

  const handleAdvancePage6Typing = useCallback(() => {
    setPage6TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage6Typing = useCallback(() => {
    setPage6Phase('monkey_done');
  }, []);

  // Page 7 callbacks
  const handlePage7MonkeyArrived = useCallback(() => {
    setPage7Phase((prev) =>
      prev === 'monkey_entering' ? 'monkey_ready' : prev,
    );
  }, []);

  const handleAdvancePage7Typing = useCallback(() => {
    setPage7TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage7Typing = useCallback(() => {
    setPage7Phase('monkey_done');
  }, []);

  // Page 8 callbacks
  const handleAdvancePage8IntroTyping = useCallback(() => {
    setPage8IntroTypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage8IntroTyping = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'intro_typing' ? 'monkey1_entering' : prev,
    );
  }, []);

  const handlePage8Monkey1Arrived = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'monkey1_entering' ? 'monkey1_typing' : prev,
    );
  }, []);

  const handleAdvancePage8Monkey1Typing = useCallback(() => {
    setPage8Monkey1TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage8Monkey1Typing = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'monkey1_typing' ? 'dog_entering' : prev,
    );
  }, []);

  const handlePage8DogArrived = useCallback(() => {
    setPage8Phase((prev) => (prev === 'dog_entering' ? 'dog_typing' : prev));
  }, []);

  const handleAdvancePage8DogTyping = useCallback(() => {
    setPage8DogTypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage8DogTyping = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'dog_typing' ? 'monkey2_entering' : prev,
    );
  }, []);

  const handlePage8Monkey2Arrived = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'monkey2_entering' ? 'monkey2_typing' : prev,
    );
  }, []);

  const handleAdvancePage8Monkey2Typing = useCallback(() => {
    setPage8Monkey2TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage8Monkey2Typing = useCallback(() => {
    setPage8Phase((prev) =>
      prev === 'monkey2_typing' ? 'awaiting_options' : prev,
    );
  }, []);

  // Page 9 callbacks
  const handleAdvancePage9Typing = useCallback(() => {
    setPage9TypedCount((prev) => prev + 1);
  }, []);

  const handleCompletePage9Typing = useCallback(() => {
    setPage9Phase((prev) => (prev === 'typing' ? 'text_done' : prev));
  }, []);

  const handleGoBack = useCallback(() => {
    if (currentPage <= 1) return;
    unlockBgmPlayback();
    playSwipeBack();
    setDirection(-1);
    setCurrentPage((prev) => Math.max(1, prev - 1));
  }, [currentPage]);

  const recordSwipeStart = (
    x: number,
    y: number,
    target: EventTarget | null,
  ) => {
    if (
      target instanceof HTMLElement &&
      (target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.closest('[data-no-swipe="true"]'))
    ) {
      swipeStartRef.current = null;
      return;
    }
    swipeStartRef.current = {x, y, time: Date.now()};
  };

  const evaluateSwipeEnd = (x: number, y: number) => {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || currentPage <= 1) return;

    const dx = x - start.x;
    const dy = y - start.y;
    const dt = Date.now() - start.time;

    if (dx > 60 && Math.abs(dx) > Math.abs(dy) * 1.35 && dt < 900) {
      handleGoBack();
    }
  };

  const handleResetToPage1 = () => {
    stopVoice();
    setDirection(-1);
    setPage2Phase('idle');
    setPage2TypedCount(0);
    setPage3Phase('monkey_entering');
    setMonkeyTypedCount(0);
    setDogTypedCount(0);
    setPage4Phase('dog_entering');
    setPage4TypedCount(0);
    setPage5Phase('dog_entering');
    setPage5TypedCount(0);
    setPage5Password('');
    setPage5Unlocked(false);
    setPage6Phase('monkey_entering');
    setPage6TypedCount(0);
    setFlashlightOn(false);
    setFlashlightPos(null);
    setPage7Phase('monkey_entering');
    setPage7TypedCount(0);
    setPage7Password('');
    setPage7Unlocked(false);
    setPage8Phase('intro_typing');
    setPage8IntroTypedCount(0);
    setPage8Monkey1TypedCount(0);
    setPage8DogTypedCount(0);
    setPage8Monkey2TypedCount(0);
    setPage8SelectedOption(null);
    setPage8ShakeKey(0);
    setPage9Phase('idle');
    setPage9TypedCount(0);
    setPage9Password('');
    setPage9Unlocked(false);
    setCurrentPage(1);
  };

  const handlePinkButtonClick = (e: MouseEvent<HTMLButtonElement>) => {
    unlockBgmPlayback();

    if (currentPage === 1) {
      playStartChime();
      triggerBurstAtButton(e, ['😈', '🎁'], 26);
      setDirection(1);
      if (page2Phase !== 'done') {
        setPage2Phase('idle');
        setPage2TypedCount(0);
      }
      setCurrentPage(2);
      return;
    }

    if (currentPage === 2) {
      if (page2Phase === 'idle') {
        playTapPop();
        setPage2Phase('typing');
        setPage2TypedCount(1);
        return;
      }
      if (page2Phase === 'typing') {
        return;
      }
      if (page2Phase === 'done') {
        playTapPop();
        setDirection(1);
        if (page3Phase !== 'dog_done') {
          setPage3Phase('monkey_entering');
          setMonkeyTypedCount(0);
          setDogTypedCount(0);
        }
        setCurrentPage(3);
      }
      return;
    }

    if (currentPage === 3) {
      if (page3Phase === 'monkey_ready') {
        playTapPop();
        setPage3Phase('monkey_typing');
        setMonkeyTypedCount(1);
        return;
      }
      if (page3Phase === 'monkey_done') {
        playTapPop();
        setPage3Phase('dog_entering');
        return;
      }
      if (page3Phase === 'dog_ready') {
        playTapPop();
        setPage3Phase('dog_typing');
        setDogTypedCount(1);
        return;
      }
      if (page3Phase === 'dog_done') {
        playTapPop();
        setDirection(1);
        if (page4Phase !== 'dog_done') {
          setPage4Phase('dog_entering');
          setPage4TypedCount(0);
        }
        setCurrentPage(4);
      }
      return;
    }

    if (currentPage === 4) {
      if (page4Phase === 'dog_ready') {
        playTapPop();
        setPage4Phase('dog_typing');
        setPage4TypedCount(1);
        return;
      }
      if (page4Phase === 'dog_done') {
        playTapPop();
        setDirection(1);
        if (!page5Unlocked && page5Phase !== 'dog_done') {
          setPage5Phase('dog_entering');
          setPage5TypedCount(0);
        }
        setCurrentPage(5);
      }
      return;
    }

    if (currentPage === 5) {
      if (page5Phase === 'dog_ready') {
        playTapPop();
        setPage5Phase('dog_typing');
        setPage5TypedCount(1);
        return;
      }
      if (
        page5Phase === 'dog_done' &&
        (page5Unlocked || page5Password === PAGE5_TARGET_PASSWORD)
      ) {
        playTapPop();
        triggerBurstAtButton(e, ['🎉'], 28);
        setPage5Unlocked(true);
        setDirection(1);
        if (page6Phase !== 'monkey_done') {
          setPage6Phase('monkey_entering');
          setPage6TypedCount(0);
        }
        setCurrentPage(6);
      }
      return;
    }

    if (currentPage === 6) {
      if (page6Phase === 'monkey_ready') {
        playTapPop();
        setPage6Phase('monkey_typing');
        setPage6TypedCount(1);
        return;
      }
      if (page6Phase === 'monkey_done') {
        playTapPop();
        setDirection(1);
        setCurrentPage(7);
      }
      return;
    }

    if (currentPage === 7) {
      playTapPop();
      setDirection(1);
      if (!page7Unlocked) {
        setPage7Phase('monkey_entering');
        setPage7TypedCount(0);
      }
      setCurrentPage(8);
      return;
    }

    if (currentPage === 8) {
      if (page7Phase === 'monkey_ready') {
        playTapPop();
        setPage7Phase('monkey_typing');
        setPage7TypedCount(1);
        return;
      }
      if (
        page7Phase === 'monkey_done' &&
        (page7Unlocked || page7Password.trim() === PAGE7_TARGET_PASSWORD)
      ) {
        playTapPop();
        setPage7Unlocked(true);
        setDirection(1);
        if (page8Phase !== 'options_ready') {
          setPage8Phase('intro_typing');
          setPage8IntroTypedCount(0);
          setPage8Monkey1TypedCount(0);
          setPage8DogTypedCount(0);
          setPage8Monkey2TypedCount(0);
        }
        setCurrentPage(9);
      }
      return;
    }

    if (currentPage === 9) {
      if (page8Phase === 'awaiting_options') {
        playTapPop();
        setPage8Phase('options_ready');
        return;
      }
      if (page8Phase === 'options_ready') {
        if (page8SelectedOption === PAGE8_CORRECT_OPTION) {
          playSuccessChime();
          triggerBurstAtButton(e, ['💥', '🎉', '💐', '🌷'], 34);
          setDirection(1);
          if (!page9Unlocked) {
            setPage9Phase('idle');
            setPage9TypedCount(0);
          }
          setCurrentPage(10);
        } else {
          playRejectBuzz();
          setPage8ShakeKey((prev) => prev + 1);
        }
      }
      return;
    }

    if (currentPage === 10) {
      if (page9Phase === 'idle') {
        playTapPop();
        setPage9Phase('typing');
        setPage9TypedCount(1);
        return;
      }
      if (page9Phase === 'text_done') {
        playTapPop();
        setPage9Phase('password_prompt');
        return;
      }
      if (
        page9Phase === 'password_prompt' &&
        (page9Unlocked || page9Password.trim() === PAGE9_TARGET_PASSWORD)
      ) {
        playStartChime();
        setPage9Unlocked(true);
        setDirection(1);
        setCurrentPage(11);
      }
      return;
    }

    if (currentPage === 11) {
      playTapPop();
      handleResetToPage1();
    }
  };

  const isPage5PasswordValid =
    page5Unlocked || page5Password === PAGE5_TARGET_PASSWORD;

  const isPage7PasswordValid =
    page7Unlocked || page7Password.trim() === PAGE7_TARGET_PASSWORD;

  const isPage9PasswordValid =
    page9Unlocked || page9Password.trim() === PAGE9_TARGET_PASSWORD;

  const isButtonLocked =
    (currentPage === 2 && page2Phase === 'typing') ||
    (currentPage === 3 &&
      (page3Phase === 'monkey_entering' ||
        page3Phase === 'monkey_typing' ||
        page3Phase === 'dog_entering' ||
        page3Phase === 'dog_typing')) ||
    (currentPage === 4 &&
      (page4Phase === 'dog_entering' || page4Phase === 'dog_typing')) ||
    (currentPage === 5 &&
      (page5Phase === 'dog_entering' ||
        page5Phase === 'dog_typing' ||
        (page5Phase === 'dog_done' && !isPage5PasswordValid))) ||
    (currentPage === 6 &&
      (page6Phase === 'monkey_entering' || page6Phase === 'monkey_typing')) ||
    (currentPage === 8 &&
      (page7Phase === 'monkey_entering' ||
        page7Phase === 'monkey_typing' ||
        (page7Phase === 'monkey_done' && !isPage7PasswordValid))) ||
    (currentPage === 9 &&
      page8Phase !== 'awaiting_options' &&
      page8Phase !== 'options_ready') ||
    (currentPage === 10 &&
      (page9Phase === 'typing' ||
        (page9Phase === 'password_prompt' && !isPage9PasswordValid)));

  const getButtonAriaLabel = () => {
    if (currentPage === 1) return '开始游戏，进入第二页';
    if (currentPage === 2) {
      if (page2Phase === 'idle') return '显示小鼻屎恶魔对话';
      if (page2Phase === 'typing') return '文字正在显示中';
      return '进入第三页';
    }
    if (currentPage === 3) {
      if (page3Phase === 'monkey_ready') return '显示小猴果对话';
      if (page3Phase === 'monkey_done') return '召唤小狗鱼';
      if (page3Phase === 'dog_ready') return '显示小狗鱼对话';
      if (page3Phase === 'dog_done') return '进入第四页';
      return '请稍候';
    }
    if (currentPage === 4) {
      if (page4Phase === 'dog_ready') return '显示小狗鱼线索';
      if (page4Phase === 'dog_done') return '进入第五页';
      return '请稍候';
    }
    if (currentPage === 5) {
      if (page5Phase === 'dog_ready') return '显示小狗鱼提示';
      if (page5Phase === 'dog_done') {
        return isPage5PasswordValid ? '密码正确，进入第六页' : '请输入正确密码';
      }
      return '请稍候';
    }
    if (currentPage === 6) {
      if (page6Phase === 'monkey_ready') return '显示小猴果提示';
      if (page6Phase === 'monkey_done') return '进入手电筒探索页面';
      return '请稍候';
    }
    if (currentPage === 7) return '进入下一页';
    if (currentPage === 8) {
      if (page7Phase === 'monkey_ready') return '显示小猴果提示';
      if (page7Phase === 'monkey_done') {
        return isPage7PasswordValid ? '密码正确，进入下一关' : '请输入正确密码';
      }
      return '请稍候';
    }
    if (currentPage === 9) {
      if (page8Phase === 'awaiting_options') return '显示所有位置选项';
      if (page8Phase === 'options_ready') return '提交答案';
      return '请稍候';
    }
    if (currentPage === 10) {
      if (page9Phase === 'idle') return '显示小鼻屎恶魔对话';
      if (page9Phase === 'typing') return '文字正在显示中';
      if (page9Phase === 'text_done') return '显示输入密码';
      return isPage9PasswordValid ? '密码正确，进入最后一页' : '请输入正确密码';
    }
    if (currentPage === 11) return '回到第一页';
    return '继续';
  };

  return (
    <MotionConfig reducedMotion="user">
      <main className="min-h-dvh w-full bg-white text-neutral-900">
        <div
          ref={stageRef}
          onTouchStart={(e) => {
            if (e.touches.length === 1) {
              recordSwipeStart(
                e.touches[0].clientX,
                e.touches[0].clientY,
                e.target,
              );
            }
          }}
          onTouchEnd={(e) => {
            if (e.changedTouches.length === 1) {
              evaluateSwipeEnd(
                e.changedTouches[0].clientX,
                e.changedTouches[0].clientY,
              );
            }
          }}
          onMouseDown={(e) => {
            if (e.button === 0) {
              recordSwipeStart(e.clientX, e.clientY, e.target);
            }
          }}
          onMouseUp={(e) => {
            if (e.button === 0) {
              evaluateSwipeEnd(e.clientX, e.clientY);
            }
          }}
          className="relative mx-auto h-dvh w-full max-w-[430px] touch-pan-y overflow-hidden bg-white"
        >
          <AnimatePresence initial={false} custom={direction}>
            {currentPage === 1 && <Page1 key="page-1" direction={direction} />}

            {currentPage === 2 && (
              <Page2
                key="page-2"
                direction={direction}
                phase={page2Phase}
                typedCount={page2TypedCount}
                onAdvanceTyping={handleAdvancePage2Typing}
                onCompleteTyping={handleCompletePage2Typing}
              />
            )}

            {currentPage === 3 && (
              <Page3
                key="page-3"
                direction={direction}
                phase={page3Phase}
                monkeyTypedCount={monkeyTypedCount}
                dogTypedCount={dogTypedCount}
                onMonkeyArrived={handleMonkeyArrived}
                onAdvanceMonkeyTyping={handleAdvanceMonkeyTyping}
                onCompleteMonkeyTyping={handleCompleteMonkeyTyping}
                onDogArrived={handleDogArrived}
                onAdvanceDogTyping={handleAdvanceDogTyping}
                onCompleteDogTyping={handleCompleteDogTyping}
              />
            )}

            {currentPage === 4 && (
              <Page4
                key="page-4"
                direction={direction}
                phase={page4Phase}
                typedCount={page4TypedCount}
                onDogArrived={handlePage4DogArrived}
                onAdvanceTyping={handleAdvancePage4Typing}
                onCompleteTyping={handleCompletePage4Typing}
              />
            )}

            {currentPage === 5 && (
              <Page5
                key="page-5"
                direction={direction}
                phase={page5Phase}
                typedCount={page5TypedCount}
                password={page5Password}
                unlocked={page5Unlocked}
                onDogArrived={handlePage5DogArrived}
                onAdvanceTyping={handleAdvancePage5Typing}
                onCompleteTyping={handleCompletePage5Typing}
                onPasswordChange={setPage5Password}
              />
            )}

            {currentPage === 6 && (
              <Page6
                key="page-6"
                direction={direction}
                phase={page6Phase}
                typedCount={page6TypedCount}
                onMonkeyArrived={handlePage6MonkeyArrived}
                onAdvanceTyping={handleAdvancePage6Typing}
                onCompleteTyping={handleCompletePage6Typing}
              />
            )}

            {currentPage === 7 && (
              <PageFlashlight
                key="page-flashlight"
                direction={direction}
                isLightOn={flashlightOn}
                pos={flashlightPos}
                onTurnOn={() => setFlashlightOn(true)}
                onPosChange={setFlashlightPos}
              />
            )}

            {currentPage === 8 && (
              <Page7
                key="page-7"
                direction={direction}
                phase={page7Phase}
                typedCount={page7TypedCount}
                password={page7Password}
                unlocked={page7Unlocked}
                onMonkeyArrived={handlePage7MonkeyArrived}
                onAdvanceTyping={handleAdvancePage7Typing}
                onCompleteTyping={handleCompletePage7Typing}
                onPasswordChange={setPage7Password}
              />
            )}

            {currentPage === 9 && (
              <Page8
                key="page-8"
                direction={direction}
                phase={page8Phase}
                introTypedCount={page8IntroTypedCount}
                monkey1TypedCount={page8Monkey1TypedCount}
                dogTypedCount={page8DogTypedCount}
                monkey2TypedCount={page8Monkey2TypedCount}
                selectedOption={page8SelectedOption}
                onAdvanceIntroTyping={handleAdvancePage8IntroTyping}
                onCompleteIntroTyping={handleCompletePage8IntroTyping}
                onMonkey1Arrived={handlePage8Monkey1Arrived}
                onAdvanceMonkey1Typing={handleAdvancePage8Monkey1Typing}
                onCompleteMonkey1Typing={handleCompletePage8Monkey1Typing}
                onDogArrived={handlePage8DogArrived}
                onAdvanceDogTyping={handleAdvancePage8DogTyping}
                onCompleteDogTyping={handleCompletePage8DogTyping}
                onMonkey2Arrived={handlePage8Monkey2Arrived}
                onAdvanceMonkey2Typing={handleAdvancePage8Monkey2Typing}
                onCompleteMonkey2Typing={handleCompletePage8Monkey2Typing}
                onSelectOption={setPage8SelectedOption}
              />
            )}

            {currentPage === 10 && (
              <Page9
                key="page-9"
                direction={direction}
                phase={page9Phase}
                typedCount={page9TypedCount}
                password={page9Password}
                unlocked={page9Unlocked}
                onAdvanceTyping={handleAdvancePage9Typing}
                onCompleteTyping={handleCompletePage9Typing}
                onPasswordChange={setPage9Password}
              />
            )}

            {currentPage === 11 && (
              <Page10 key="page-10" direction={direction} />
            )}
          </AnimatePresence>

          {currentPage === 9 && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 z-20 h-28 bg-gradient-to-t from-white via-white/90 to-transparent"
            />
          )}

          {currentPage <= 11 && (
            <div
              className={`pointer-events-none absolute inset-0 z-30 flex flex-col items-center ${
                currentPage === 1
                  ? 'justify-center pb-[62px]'
                  : currentPage === 11
                    ? 'justify-end pb-6'
                    : 'justify-end pb-9'
              }`}
            >
              <PinkArrowButton
                mode={currentPage === 1 ? 'hero' : 'docked'}
                arrowDirection={currentPage === 11 ? 'left' : 'right'}
                caption={currentPage === 11 ? '回到第一页' : undefined}
                disabled={isButtonLocked}
                shakeKey={currentPage === 9 ? page8ShakeKey : 0}
                onClick={handlePinkButtonClick}
                ariaLabel={getButtonAriaLabel()}
              />
            </div>
          )}

          <EmojiBurstOverlay burst={emojiBurst} />
        </div>
      </main>
    </MotionConfig>
  );
}

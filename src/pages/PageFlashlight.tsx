import {
  type PointerEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {motion} from 'motion/react';
import {pageSlideTransition, pageSlideVariants} from '../utils/pageTransition';
import {playFlashlightClick} from '../utils/sound';

interface PageFlashlightProps {
  direction: number;
  isLightOn: boolean;
  pos: {x: number; y: number} | null;
  onTurnOn: () => void;
  onPosChange: (pos: {x: number; y: number}) => void;
}

// Comfortable touch target wrapping a much smaller visual flashlight
const HIT_WIDTH = 48;
const HIT_HEIGHT = 58;
const VISUAL_WIDTH = 28;
const VISUAL_HEIGHT = 39;

const INITIAL_TOP = 64;
const INITIAL_RIGHT = 20;
const EDGE_PADDING = 6;

const BEAM_RADIUS = 150;
const BEAM_CENTER_ANGLE = -Math.PI / 2; // Straight upward above the flashlight

// Nested fan wedges from wide/soft outer feathering to crisp clear inner beam
const FEATHER_WEDGE_STEPS: ReadonlyArray<{
  halfAngleDeg: number;
  radiusScale: number;
  alpha: number;
}> = [
  {halfAngleDeg: 34, radiusScale: 1.0, alpha: 0.14},
  {halfAngleDeg: 30, radiusScale: 0.95, alpha: 0.24},
  {halfAngleDeg: 26, radiusScale: 0.9, alpha: 0.38},
  {halfAngleDeg: 22, radiusScale: 0.85, alpha: 0.6},
  {halfAngleDeg: 19, radiusScale: 0.8, alpha: 0.86},
  {halfAngleDeg: 16, radiusScale: 0.74, alpha: 1.0},
];

export function PageFlashlight({
  direction,
  isLightOn,
  pos: controlledPos,
  onTurnOn,
  onPosChange,
}: PageFlashlightProps) {
  const stageRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const [stageSize, setStageSize] = useState<{width: number; height: number}>({
    width: 390,
    height: 844,
  });
  const [defaultPos, setDefaultPos] = useState<{x: number; y: number}>({
    x: 390 - INITIAL_RIGHT - HIT_WIDTH,
    y: INITIAL_TOP,
  });

  const pos = controlledPos ?? defaultPos;

  const dragStateRef = useRef<{
    pointerId: number;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Track stage size and keep initial top-right position responsive
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;

    const sync = () => {
      const w = el.clientWidth;
      const h = el.clientHeight;
      if (w <= 0 || h <= 0) return;

      setStageSize({width: w, height: h});
      setDefaultPos({
        x: Math.max(EDGE_PADDING, w - INITIAL_RIGHT - HIT_WIDTH),
        y: INITIAL_TOP,
      });
      if (controlledPos) {
        const clampedX = Math.min(
          Math.max(EDGE_PADDING, controlledPos.x),
          w - HIT_WIDTH - EDGE_PADDING,
        );
        const clampedY = Math.min(
          Math.max(EDGE_PADDING, controlledPos.y),
          h - HIT_HEIGHT - EDGE_PADDING,
        );
        if (clampedX !== controlledPos.x || clampedY !== controlledPos.y) {
          onPosChange({x: clampedX, y: clampedY});
        }
      }
    };

    sync();

    const observer =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(sync) : null;
    observer?.observe(el);
    window.addEventListener('resize', sync);

    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', sync);
    };
  }, [controlledPos, onPosChange]);

  // Draw black mask layer and upward feathered fan-shaped beam cutout
  const drawMask = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const {width, height} = stageSize;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const targetW = Math.max(1, Math.floor(width * dpr));
    const targetH = Math.max(1, Math.floor(height * dpr));

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    // Full black overlay covering the 1-11.png room illustration
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    if (!isLightOn) return;

    // Origin right at the top yellow lens of the centered visual flashlight
    const originX = pos.x + HIT_WIDTH / 2;
    const originY = pos.y + (HIT_HEIGHT - VISUAL_HEIGHT) / 2 + 2;

    // Cut out feathered upward fan-shaped sector from the black mask
    ctx.globalCompositeOperation = 'destination-out';

    for (const step of FEATHER_WEDGE_STEPS) {
      const r = BEAM_RADIUS * step.radiusScale;
      const halfRad = (step.halfAngleDeg * Math.PI) / 180;
      const startAngle = BEAM_CENTER_ANGLE - halfRad;
      const endAngle = BEAM_CENTER_ANGLE + halfRad;

      const grad = ctx.createRadialGradient(
        originX,
        originY,
        2,
        originX,
        originY,
        r,
      );
      grad.addColorStop(0, `rgba(0, 0, 0, ${step.alpha})`);
      grad.addColorStop(0.62, `rgba(0, 0, 0, ${step.alpha})`);
      grad.addColorStop(0.86, `rgba(0, 0, 0, ${step.alpha * 0.45})`);
      grad.addColorStop(1, 'rgba(0, 0, 0, 0)');

      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.arc(originX, originY, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fill();
    }

    // Soft feathered circular halo right around the yellow bulb tip
    const bulbHalo = ctx.createRadialGradient(
      originX,
      originY,
      1,
      originX,
      originY,
      22,
    );
    bulbHalo.addColorStop(0, 'rgba(0, 0, 0, 1)');
    bulbHalo.addColorStop(0.55, 'rgba(0, 0, 0, 0.5)');
    bulbHalo.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = bulbHalo;
    ctx.beginPath();
    ctx.arc(originX, originY, 22, 0, Math.PI * 2);
    ctx.fill();

    // Subtle warm light tint on top for realistic glowing halo without hiding the sketch
    ctx.globalCompositeOperation = 'source-over';
    const glow = ctx.createRadialGradient(
      originX,
      originY,
      2,
      originX,
      originY,
      BEAM_RADIUS * 0.88,
    );
    glow.addColorStop(0, 'rgba(255, 248, 175, 0.2)');
    glow.addColorStop(0.5, 'rgba(255, 248, 195, 0.08)');
    glow.addColorStop(1, 'rgba(255, 248, 195, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.moveTo(originX, originY);
    ctx.arc(
      originX,
      originY,
      BEAM_RADIUS * 0.88,
      BEAM_CENTER_ANGLE - (29 * Math.PI) / 180,
      BEAM_CENTER_ANGLE + (29 * Math.PI) / 180,
    );
    ctx.closePath();
    ctx.fill();
  }, [isLightOn, pos.x, pos.y, stageSize]);

  useLayoutEffect(() => {
    drawMask();
  }, [drawMask]);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!stageRect) return;

    if (!isLightOn) {
      playFlashlightClick(true);
      onTurnOn();
    } else {
      playFlashlightClick(false);
    }

    e.currentTarget.setPointerCapture(e.pointerId);
    const localX = e.clientX - stageRect.left;
    const localY = e.clientY - stageRect.top;

    dragStateRef.current = {
      pointerId: e.pointerId,
      offsetX: localX - pos.x,
      offsetY: localY - pos.y,
    };
  };

  const handlePointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;

    e.stopPropagation();
    const stageRect = stageRef.current?.getBoundingClientRect();
    if (!stageRect) return;

    const localX = e.clientX - stageRect.left;
    const localY = e.clientY - stageRect.top;

    const clampedX = Math.min(
      Math.max(EDGE_PADDING, localX - drag.offsetX),
      stageSize.width - HIT_WIDTH - EDGE_PADDING,
    );
    const clampedY = Math.min(
      Math.max(EDGE_PADDING, localY - drag.offsetY),
      stageSize.height - HIT_HEIGHT - EDGE_PADDING,
    );

    onPosChange({x: clampedX, y: clampedY});
  };

  const handlePointerUp = (e: PointerEvent<HTMLButtonElement>) => {
    const drag = dragStateRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    e.stopPropagation();
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragStateRef.current = null;
  };

  return (
    <motion.section
      ref={stageRef}
      custom={direction}
      variants={pageSlideVariants}
      initial="enter"
      animate="center"
      exit="exit"
      transition={pageSlideTransition}
      className="absolute inset-0 h-full w-full overflow-hidden bg-[#EBEBEB] select-none will-change-transform"
    >
      {/* Hidden room illustration */}
      <img
        src="/assets/aistudio/1-11_a78c6cbd.png"
        alt="隐藏线索房间"
        referrerPolicy="no-referrer"
        draggable={false}
        className="pointer-events-none absolute inset-0 z-0 h-full w-full object-cover object-center"
      />

      {/* Full black mask canvas with feathered fan cutout */}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-10 h-full w-full"
      />

      {/* Draggable / clickable small flashlight starting in the upper-right corner */}
      <button
        type="button"
        data-no-swipe="true"
        aria-label={isLightOn ? '拖动小手电筒照亮画面' : '点击打开小手电筒'}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0)`,
          width: `${HIT_WIDTH}px`,
          height: `${HIT_HEIGHT}px`,
        }}
        className="absolute top-0 left-0 z-20 flex cursor-grab touch-none items-center justify-center p-0 active:cursor-grabbing"
      >
        <img
          src="/assets/aistudio/light_7c21faa8.png"
          alt="小手电筒"
          referrerPolicy="no-referrer"
          draggable={false}
          style={{
            width: `${VISUAL_WIDTH}px`,
            height: `${VISUAL_HEIGHT}px`,
          }}
          className="pointer-events-none object-contain"
        />
      </button>
    </motion.section>
  );
}

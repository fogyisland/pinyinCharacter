'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { SutraChunkText } from '@/lib/sutra-types';

interface Props {
  chunk: SutraChunkText;
  /** 经名，显示在观经界面顶部。 */
  sutraTitle?: string;
  /** 离开观经（回到普通阅读视图）。 */
  onExit: () => void;
}

/** 传统山水画作为背景，压暗后只留隐约的山林气韵。 */
const ZEN_ART = '/images/culture/topic-thought.webp';
/** 本地合成的禅意环境音（钵音 + 气流），60 秒无接缝循环，无需外网。 */
const AMBIENT_SRC = '/audio/zen-ambience.mp3';
/**
 * 竖排下每列的推进宽度就是行高（line-height），这里与下方经文的
 * `lineHeight: 1.65` 保持一致，使「1 列/秒」真的等于每秒推进一列。
 */
const COLUMN_RATIO = 1.65;
/** 速度下限/上限（列/秒）。默认 0.1 列/秒，即十秒推进一列。 */
const MIN_SPEED = 0.05;
const MAX_SPEED = 40;
/** 每滚一格速度翻倍或减半，慢速段也能精细调节。 */
const SPEED_FACTOR = 2;

/** 把速度格式化：小于 1 列/秒时保留两位小数，避免浮点噪声。 */
function formatSpeed(speed: number): string {
  return speed < 1 ? speed.toFixed(2) : String(speed);
}

/** 每列所需秒数，给「列/秒」数值一个直观的中文说明。 */
function secondsPerColumn(speed: number): string {
  const seconds = 1 / speed;
  return Number.isInteger(seconds) ? String(seconds) : seconds.toFixed(1);
}

/** 香炉青烟：位置/尺寸/延时固定，避免 SSR 与客户端水合不一致。 */
const SMOKE_WISPS = [
  { left: '7%', width: 220, height: 150, delay: '0s', duration: '13s' },
  { left: '28%', width: 170, height: 130, delay: '3.4s', duration: '15s' },
  { left: '66%', width: 190, height: 140, delay: '6.1s', duration: '14s' },
  { left: '89%', width: 240, height: 160, delay: '9.2s', duration: '16s' },
] as const;

/** 烛光里浮动的微尘。 */
const MOTES = [
  { left: '6%', top: '72%', delay: '0s', duration: '10s' },
  { left: '14%', top: '38%', delay: '2.1s', duration: '12s' },
  { left: '22%', top: '84%', delay: '4.7s', duration: '9s' },
  { left: '31%', top: '26%', delay: '1.3s', duration: '13s' },
  { left: '39%', top: '66%', delay: '5.9s', duration: '11s' },
  { left: '47%', top: '42%', delay: '3.6s', duration: '14s' },
  { left: '55%', top: '88%', delay: '0.8s', duration: '10s' },
  { left: '63%', top: '32%', delay: '6.4s', duration: '12s' },
  { left: '71%', top: '76%', delay: '2.8s', duration: '9s' },
  { left: '79%', top: '48%', delay: '5.2s', duration: '13s' },
  { left: '87%', top: '68%', delay: '1.7s', duration: '11s' },
  { left: '94%', top: '34%', delay: '4.3s', duration: '14s' },
] as const;

/**
 * 焚香观经：一个沉浸式的竖排卷轴冥想空间。
 *
 * 进入后整页变为暗色禅室：压暗的山水画缓缓漂移、香炉青烟上升、烛光微尘
 * 浮动，并播放本地合成的钵音环境声。经文 `writing-mode: vertical-rl`
 * 竖排、列自右向左排开；窗框 overflow-hidden，只露当前窗口。轨道随时间
 * 向右位移（translateX 正向），把左侧的后续列逐列推入窗框——这正是传统
 * 卷轴「从右向左」的阅读顺序：先读右边的首列，再依次向左推进。
 *
 * 交互：
 *   - 速度数字上滚轮 → 调速（0.05–40 列/秒，默认 0.1 即十秒一列，每格翻倍/减半）
 *   - 经文窗框上 Shift + 滚轮 → 调字号（20–72px）
 *   - 空格 → 暂停/继续；Esc → 退出
 *   - 底部「禅音」按钮 → 开关背景音；滑杆调音量
 */
export function SutraScrollView({ chunk, sutraTitle = '经文', onExit }: Props) {
  const [speed, setSpeed] = useState(0.1);
  const [playing, setPlaying] = useState(true);
  const [progress, setProgress] = useState(0);
  const [fontSize, setFontSize] = useState(40);
  const [soundOn, setSoundOn] = useState(true);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const [volume, setVolume] = useState(0.7);

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const speedControlRef = useRef<HTMLDivElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const offsetRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  /** 可滚动总距离（px）：轨道总宽 − 窗框宽。 */
  const [scrollRange, setScrollRange] = useState(0);

  const measure = useCallback(() => {
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!track || !viewport) return;
    setScrollRange(Math.max(0, track.scrollWidth - viewport.clientWidth));
  }, []);

  useEffect(() => {
    measure();
    const track = trackRef.current;
    const viewport = viewportRef.current;
    if (!track || !viewport || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(track);
    observer.observe(viewport);
    // Web 字体异步加载完成也会改变列宽，再测一次。
    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(measure).catch(() => undefined);
    }
    return () => observer.disconnect();
  }, [measure, fontSize, chunk]);

  /** 回卷到起点（最右），重新开始。 */
  const rewind = useCallback(() => {
    offsetRef.current = 0;
    setProgress(0);
    lastFrameRef.current = null;
    setPlaying(true);
    const track = trackRef.current;
    if (track) track.style.transform = 'translateX(0px)';
  }, []);

  // 换章时回卷。
  useEffect(() => {
    rewind();
  }, [chunk.id, rewind]);

  // 尊重「减少动态效果」的系统偏好：默认停住，由用户自行开始。
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      setPlaying(false);
    }
  }, []);

  // 滚动主循环：轨道向右位移（translateX 正向），把左侧的后续列推入窗框。
  useEffect(() => {
    if (!playing) {
      lastFrameRef.current = null;
      return undefined;
    }
    const step = (now: number) => {
      const last = lastFrameRef.current;
      if (last !== null) {
        const dt = Math.min(now - last, 100); // 标签页切走回来时避免大跳
        offsetRef.current += (speed * fontSize * COLUMN_RATIO * dt) / 1000;
        const max = scrollRange;
        // ⚠️ 首帧 scrollRange 可能还是 0（尚未测量）。此时绝不能判定为
        // 「已到终点」而停播，否则卷轴刚打开就静止——这正是之前
        // 「什么效果都没有」的根因。等测量完成后再判断。
        if (max > 0 && offsetRef.current >= max) {
          offsetRef.current = max;
          setProgress(1);
          setPlaying(false);
        } else {
          setProgress(max > 0 ? offsetRef.current / max : 0);
        }
        const track = trackRef.current;
        if (track) track.style.transform = `translateX(${offsetRef.current}px)`;
      }
      lastFrameRef.current = now;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    };
  }, [playing, speed, fontSize, scrollRange]);

  // 禅意背景音：浏览器自动播放策略可能在无用户手势时拒绝，遇到时显示提示，
  // 并在用户首次触摸画面时重试。
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio || typeof audio.play !== 'function') return;
    audio.volume = volume;
    if (!soundOn) {
      if (typeof audio.pause === 'function') audio.pause();
      setSoundBlocked(false);
      return;
    }
    try {
      const attempt: Promise<void> | undefined = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        void attempt.then(() => setSoundBlocked(false)).catch(() => setSoundBlocked(true));
      }
    } catch {
      setSoundBlocked(true);
    }
  }, [soundOn, volume]);

  const resumeSound = useCallback(() => {
    const audio = audioRef.current;
    if (!soundOn || !audio || typeof audio.play !== 'function') return;
    try {
      const attempt: Promise<void> | undefined = audio.play();
      if (attempt && typeof attempt.then === 'function') {
        void attempt.then(() => setSoundBlocked(false)).catch(() => undefined);
      }
    } catch {
      // 浏览器仍拒绝自动播放；保持提示，等下一次用户手势再试。
    }
  }, [soundOn]);

  // 键盘：Esc 退出，空格暂停/继续（焦点在按钮上时交给按钮自己处理）。
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onExit();
      } else if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
        event.preventDefault();
        setPlaying((value) => !value);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onExit]);

  const lines = useMemo(
    () => chunk.content.filter((line) => line.trim() !== ''),
    [chunk],
  );

  /** 调速：上滚/＋ 翻倍（更快），下滚/− 减半（更慢）。 */
  const changeSpeed = useCallback((direction: 1 | -1) => {
    setSpeed((value) => {
      const next = direction > 0 ? value * SPEED_FACTOR : value / SPEED_FACTOR;
      const clamped = Math.max(MIN_SPEED, Math.min(MAX_SPEED, next));
      return Math.round(clamped * 1000) / 1000;
    });
  }, []);

  // React 把 onWheel 注册为 passive 监听器，回调里的 preventDefault() 会被
  // 忽略并打印警告。这里用原生 non-passive 监听器，才能真正拦住页面滚动。
  useEffect(() => {
    const control = speedControlRef.current;
    if (!control) return undefined;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      changeSpeed(event.deltaY < 0 ? 1 : -1);
    };
    control.addEventListener('wheel', onWheel, { passive: false });
    return () => control.removeEventListener('wheel', onWheel);
  }, [changeSpeed]);

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return undefined;
    const onWheel = (event: WheelEvent) => {
      if (!event.shiftKey) return; // 普通滚轮不拦截，页面仍可上下滚动
      event.preventDefault();
      event.stopPropagation();
      setFontSize((value) => Math.max(20, Math.min(72, value + (event.deltaY < 0 ? 2 : -2))));
    };
    viewport.addEventListener('wheel', onWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', onWheel);
  }, []);

  const bumpFont = useCallback((delta: number) => {
    setFontSize((value) => Math.max(20, Math.min(72, value + delta)));
  }, []);

  const windowHeight = Math.min(620, Math.max(380, Math.round(fontSize * 10.5)));
  const percent = Math.round(progress * 100);

  return (
    <div className="zen-view font-kai" data-sutra-scroll onPointerDown={resumeSound}>
      {/* 背景音（循环、预加载；音量由 state 控制） */}
      <audio ref={audioRef} src={AMBIENT_SRC} loop preload="auto" aria-hidden="true" />

      {/* 山水背景 + 暗角 + 烛光 */}
      <div
        aria-hidden="true"
        className="zen-art"
        style={{ backgroundImage: `url("${ZEN_ART}")` }}
      />
      <div aria-hidden="true" className="zen-veil" />

      {/* 香炉青烟 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {SMOKE_WISPS.map((wisp, index) => (
          <div
            key={index}
            className="zen-smoke"
            style={{
              left: wisp.left,
              width: wisp.width,
              height: wisp.height,
              animationDelay: wisp.delay,
              animationDuration: wisp.duration,
            }}
          />
        ))}
      </div>

      {/* 浮动的微尘 */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {MOTES.map((mote, index) => (
          <div
            key={index}
            className="zen-mote"
            style={{
              left: mote.left,
              top: mote.top,
              animationDelay: mote.delay,
              animationDuration: mote.duration,
            }}
          />
        ))}
      </div>

      {/* 顶部：禅印、经名、退出 */}
      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-4 px-5 py-5 sm:px-10 sm:py-7">
        <div className="flex items-center gap-4">
          <span
            aria-hidden="true"
            className="grid size-12 place-items-center border-2 border-[#b4483a] text-2xl leading-none text-[#d06452] shadow-[0_0_20px_rgba(180,72,58,0.35)] sm:size-14"
            style={{ transform: 'rotate(-5deg)' }}
          >
            禪
          </span>
          <div>
            <p className="text-[11px] tracking-[0.42em] text-[#a89d7d]">焚香观经</p>
            <h1 className="mt-1 text-xl tracking-[0.14em] text-[#efe0bb] sm:text-2xl">
              《{sutraTitle}》
            </h1>
          </div>
        </div>
        <button
          type="button"
          onClick={onExit}
          className="rounded-md border border-[#c9a86a]/30 bg-black/25 px-3 py-2 text-xs tracking-[0.2em] text-[#d8c39a] backdrop-blur-sm transition-colors hover:border-[#c9a86a]/70 hover:bg-black/45 sm:px-4 sm:text-sm"
          aria-label="退出观经"
        >
          退出观经 <span aria-hidden="true">×</span>
        </button>
      </header>

      {/* 中央：卷轴窗框 */}
      <main className="absolute inset-0 z-10 flex flex-col items-center justify-center px-4 pb-44 pt-24 sm:px-10 sm:pb-40">
        <p className="mb-4 text-center text-[11px] tracking-[0.42em] text-[#a7a287] sm:text-xs">
          经文自右向左 · 缓缓展开
        </p>
        <div className="flex w-full max-w-[1120px] items-stretch gap-2 sm:gap-3">
          <div className="zen-rod" style={{ height: windowHeight, maxHeight: '70vh' }} aria-hidden="true" />
          <div
            ref={viewportRef}
            className="zen-scroll-window relative w-full"
            style={{ height: windowHeight, maxHeight: '70vh' }}
            data-scroll-viewport
            data-scroll-height={windowHeight}
            title="Shift + 滚轮调字号"
          >
            {/* 上下微弱遮罩，让字从暗处浮出 */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(0,0,0,0.32), transparent 18%, transparent 82%, rgba(0,0,0,0.32))',
              }}
            />
            {/* 竖排轨道：absolute 于窗框右缘，随时间向左位移 */}
            <div
              ref={trackRef}
              className="absolute right-0 top-0 h-full will-change-transform"
              style={{ writingMode: 'vertical-rl', width: 'max-content' }}
              data-scroll-track
              data-font-size={fontSize}
            >
              {lines.map((line, index) => (
                <p
                  key={index}
                  className="zen-text inline-block px-3 sm:px-4"
                  style={{ fontSize, lineHeight: 1.65, letterSpacing: '0.14em' }}
                >
                  {line}
                </p>
              ))}
            </div>
          </div>
          <div className="zen-rod" style={{ height: windowHeight, maxHeight: '70vh' }} aria-hidden="true" />
        </div>
        <p className="mt-5 text-center text-[11px] tracking-[0.2em] text-[#8c8a72]">
          {chunk.label} · 共 {lines.length} 列
        </p>
      </main>

      {/* 底部：禅音 / 播放 / 调速 / 字号 / 进度 */}
      <footer className="absolute inset-x-0 bottom-0 z-20 px-3 pb-3 sm:px-10 sm:pb-6">
        <div className="mx-auto max-w-[1120px] rounded-xl border border-[#c9a86a]/20 bg-[#0c110e]/80 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-3 text-xs text-[#d8c39a] sm:gap-x-7 sm:text-sm">
            {/* 禅意背景音开关 */}
            <button
              type="button"
              onClick={() => setSoundOn((value) => !value)}
              aria-pressed={soundOn}
              aria-label={soundOn ? '关闭禅意背景音' : '开启禅意背景音'}
              data-sound-toggle
              className="flex items-center gap-2 rounded-md border border-[#c9a86a]/30 px-3 py-1.5 transition-colors hover:bg-[#c9a86a]/10"
            >
              {soundOn ? (
                <span className="zen-eq flex h-4 items-center gap-[2px]" aria-hidden="true">
                  <i style={{ animationDelay: '0s' }} />
                  <i style={{ animationDelay: '0.2s' }} />
                  <i style={{ animationDelay: '0.45s' }} />
                </span>
              ) : (
                <span aria-hidden="true" className="text-[#8c8a72]">
                  ○
                </span>
              )}
              <span>{soundOn ? '禅音' : '静音'}</span>
            </button>

            {soundOn && (
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(volume * 100)}
                onChange={(event) => setVolume(Number(event.target.value) / 100)}
                aria-label="背景音量"
                className="h-1 w-20 cursor-pointer accent-[#c9a86a] sm:w-24"
              />
            )}

            <span className="hidden h-5 w-px bg-[#c9a86a]/20 sm:block" aria-hidden="true" />

            {/* 暂停 / 继续 */}
            <button
              type="button"
              onClick={() => setPlaying((value) => !value)}
              aria-pressed={playing}
              data-play-toggle
              className="rounded-md border border-[#c9a86a]/30 px-3 py-1.5 transition-colors hover:bg-[#c9a86a]/10"
            >
              {playing ? '暂停' : '继续'}
            </button>
            <button
              type="button"
              onClick={rewind}
              className="rounded-md border border-[#c9a86a]/30 px-3 py-1.5 transition-colors hover:bg-[#c9a86a]/10"
            >
              回卷
            </button>

            {/* 速度：滚轮调；± 按钮给触屏 */}
            <div ref={speedControlRef} className="flex items-center gap-2" data-speed-control>
              <span className="text-[#a7a287]">速度</span>
              <button
                type="button"
                onClick={() => changeSpeed(-1)}
                aria-label="减速"
                className="grid size-7 place-items-center rounded border border-[#c9a86a]/30 hover:bg-[#c9a86a]/10"
              >
                −
              </button>
              <span
                className="w-9 cursor-ns-resize select-none text-center text-base tabular-nums text-[#e8c884]"
                title="在此滚动滚轮调速"
                data-speed-value
              >
                {formatSpeed(speed)}
              </span>
              <button
                type="button"
                onClick={() => changeSpeed(1)}
                aria-label="加速"
                className="grid size-7 place-items-center rounded border border-[#c9a86a]/30 hover:bg-[#c9a86a]/10"
              >
                ＋
              </button>
              <span className="hidden text-[11px] text-[#8c8a72] lg:inline">
                列/秒 · 约 {secondsPerColumn(speed)} 秒一列
              </span>
            </div>

            {/* 字号：± 按钮兜底（桌面端也可 Shift + 滚轮） */}
            <div className="flex items-center gap-2">
              <span className="text-[#a7a287]">字号</span>
              <button
                type="button"
                onClick={() => bumpFont(-2)}
                aria-label="减小字号"
                className="grid size-7 place-items-center rounded border border-[#c9a86a]/30 hover:bg-[#c9a86a]/10"
              >
                −
              </button>
              <span className="w-9 text-center text-base tabular-nums text-[#e8c884]">{fontSize}</span>
              <button
                type="button"
                onClick={() => bumpFont(2)}
                aria-label="增大字号"
                className="grid size-7 place-items-center rounded border border-[#c9a86a]/30 hover:bg-[#c9a86a]/10"
              >
                ＋
              </button>
            </div>

            <span className="ml-auto tabular-nums text-[#c9a86a]" data-scroll-progress>
              {percent}%
            </span>
          </div>

          {/* 进度条 */}
          <div className="mt-3 h-[2px] w-full overflow-hidden rounded-full bg-[#c9a86a]/15">
            <div
              className="h-full rounded-full bg-[#c9a86a] shadow-[0_0_8px_rgba(201,168,106,0.7)] transition-[width] duration-150"
              style={{ width: `${percent}%` }}
            />
          </div>
          <p className="mt-2 text-center text-[11px] tracking-[0.08em] text-[#8c8a72]">
            {soundOn && soundBlocked ? '轻触画面开启禅音 · ' : ''}
            滚轮调速 · Shift + 滚轮调字号 · 空格暂停 · Esc 退出
          </p>
        </div>
      </footer>
    </div>
  );
}

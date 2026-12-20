// @vitest-environment happy-dom
import { describe, it, expect } from 'vitest';
import { render, fireEvent } from '@testing-library/react';
import { SutraScrollView } from '@/components/sutra/SutraScrollView';
import type { SutraChunkText } from '@/lib/sutra-types';

const chunk: SutraChunkText = { id: 0, label: '第一品', content: ['观自在菩萨', '行深般若'] };

function query(container: HTMLElement, selector: string): HTMLElement {
  const element = container.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`missing element: ${selector}`);
  return element;
}

function trackFontSize(container: HTMLElement): number {
  return Number(query(container, '[data-scroll-track]').dataset.fontSize);
}

describe('SutraScrollView — 焚香观经（沉浸式竖排卷轴）', () => {
  it('renders vertical-rl writing mode: columns read top-to-bottom, right-to-left', () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const track = query(container, '[data-scroll-track]');
    expect(track.style.writingMode).toBe('vertical-rl');
    expect(track.style.width).toBe('max-content');
    // 卷轴 + 窗户：窗框只露当前窗口，且是足够高的横长方形
    const viewport = query(container, '[data-scroll-viewport]');
    expect(viewport.className).toContain('zen-scroll-window');
    expect(viewport.className).toContain('w-full');
    expect(Number(viewport.dataset.scrollHeight)).toBeGreaterThan(380);
  });

  it('renders every non-empty line as a column', () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    expect(container.querySelectorAll('[data-scroll-track] p')).toHaveLength(2);
  });

  it('renders the Zen ambience: background painting, incense smoke, motes and sound', () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    expect(query(container, '.zen-art').style.backgroundImage).toContain('topic-thought.webp');
    expect(container.querySelectorAll('.zen-smoke').length).toBeGreaterThan(0);
    expect(container.querySelectorAll('.zen-mote').length).toBeGreaterThan(0);
    const audio = query(container, 'audio');
    expect(audio.getAttribute('src')).toBe('/audio/zen-ambience.mp3');
    expect(audio.hasAttribute('loop')).toBe(true);
    expect(query(container, '[data-sound-toggle]').getAttribute('aria-pressed')).toBe('true');
  });

  it('exposes pause / rewind / exit / progress controls', () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    expect(container.textContent).toContain('暂停');
    expect(container.textContent).toContain('回卷');
    expect(container.textContent).toContain('退出观经');
    expect(query(container, '[data-scroll-progress]').textContent).toBe('0%');
    expect(query(container, '[data-play-toggle]').getAttribute('aria-pressed')).toBe('true');
    // 默认十秒一列（0.1 列/秒）
    expect(query(container, '[data-speed-value]').textContent).toBe('0.10');
  });

  it('toggles the Zen background sound', async () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const toggle = query(container, '[data-sound-toggle]');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(toggle);
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(query(container, '[data-sound-toggle]').getAttribute('aria-pressed')).toBe('false');
    expect(query(container, '[data-sound-toggle]').textContent).toContain('静音');
  });

  it('wheel over speed control adjusts speed', async () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const control = query(container, '[data-speed-control]');
    const before = Number(query(control, '[data-speed-value]').textContent);
    fireEvent.wheel(control, { deltaY: -100 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    const after = Number(query(control, '[data-speed-value]').textContent);
    // 上滚一格翻倍（更快）
    expect(after).toBe(before * 2);
  });

  it('＋ button increases font size', async () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const before = trackFontSize(container);
    fireEvent.click(query(container, '[aria-label="增大字号"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trackFontSize(container)).toBe(before + 2);
  });

  it('− button decreases font size', async () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const before = trackFontSize(container);
    fireEvent.click(query(container, '[aria-label="减小字号"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trackFontSize(container)).toBe(before - 2);
  });

  it('exit button calls onExit', async () => {
    let exited = false;
    const { container } = render(
      <SutraScrollView chunk={chunk} onExit={() => { exited = true; }} />,
    );
    fireEvent.click(query(container, '[aria-label="退出观经"]'));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(exited).toBe(true);
  });

  // happy-dom 的合成 WheelEvent 不携带 shiftKey（恒为 undefined），所以
  // 「Shift+滚轮调字号」无法在此环境做正向断言；无修饰键滚轮不改字号这条
  // 负向路径是环境可测的，钉在这里防止有人把普通滚轮也拦下来。
  it('plain wheel over the viewport does NOT change font size', async () => {
    const { container } = render(<SutraScrollView chunk={chunk} onExit={() => {}} />);
    const viewport = query(container, '[data-scroll-viewport]');
    const before = trackFontSize(container);
    fireEvent.wheel(viewport, { deltaY: -100 });
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(trackFontSize(container)).toBe(before);
  });
});

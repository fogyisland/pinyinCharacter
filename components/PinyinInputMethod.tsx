'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchCandidates, type Candidate } from '@/lib/api';
import { useAppStore } from '@/lib/store';
import { createHistoryRequest } from '@/lib/api-history';
import { useDifficulty } from '@/lib/use-difficulty';
import { DifficultyPicker } from '@/components/common/DifficultyPicker';
import { applyDifficulty } from '@/lib/pinyin-input-difficulty';
import { ReadAloudButton } from './ReadAloudButton';

export function PinyinInputMethod() {
  const safeMode = useAppStore((s) => s.safeMode);
  const script = useAppStore((s) => s.script);
  const user = useAppStore((s) => s.user);
  const [buffer, setBuffer] = useState('');
  const [committed, setCommitted] = useState('');
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const { difficulty, setDifficulty } = useDifficulty();
  const inputRef = useRef<HTMLInputElement>(null);
  const idleRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef<{ input: string; ts: number } | null>(null);

  // Debounced candidate fetch
  useEffect(() => {
    if (!buffer) {
      setCandidates([]);
      return;
    }
    const timer = setTimeout(async () => {
      const res = await fetchCandidates(buffer, safeMode, script);
      if (res.ok) setCandidates(applyDifficulty(res.data.candidates, difficulty));
    }, 80);
    return () => clearTimeout(timer);
  }, [buffer, safeMode, script, difficulty]);

  const pick = (i: number) => {
    const c = candidates[i];
    if (!c) return;
    setCommitted((prev) => prev + c.char);
    setBuffer('');
    setCandidates([]);
    inputRef.current?.focus();
  };

  const backspace = () => {
    if (buffer) {
      setBuffer((b) => b.slice(0, -1));
    } else if (committed) {
      setCommitted((c) => c.slice(0, -1));
    }
  };

  const clear = () => {
    setBuffer('');
    setCommitted('');
    setCandidates([]);
  };

  const saveHistory = useCallback(async (input: string) => {
    if (!user) return;
    const last = lastSavedRef.current;
    if (last && last.input === input && Date.now() - last.ts < 60_000) return;
    try {
      await createHistoryRequest({
        kind: 'pinyin2text',
        input,
        output: input,
        char_count: input.length,
        dedup: true,
      });
      lastSavedRef.current = { input, ts: Date.now() };
    } catch (e) {
      console.error('history save failed', e);
    }
  }, [user]);

  // Auto-save on 6s idle (or when committed becomes non-empty after a pause)
  useEffect(() => {
    if (!user) return;
    if (idleRef.current) clearTimeout(idleRef.current);
    if (!committed) return;
    idleRef.current = setTimeout(() => {
      if (committed.length >= 2) void saveHistory(committed);
    }, 6000);
    return () => {
      if (idleRef.current) clearTimeout(idleRef.current);
    };
  }, [committed, user, saveHistory]);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between mb-2">
        <DifficultyPicker value={difficulty} onChange={setDifficulty} />
      </div>
      <input
        ref={inputRef}
        value={buffer}
        onChange={(e) => {
          // Accept only letters, digits, apostrophe
          const v = e.target.value.replace(/[^a-zA-Z1-5']/g, '');
          setBuffer(v);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Backspace') {
            e.preventDefault();
            backspace();
            return;
          }
          if (e.key === ' ') {
            e.preventDefault();
            pick(0);
            return;
          }
          if (/^[1-9]$/.test(e.key)) {
            e.preventDefault();
            const idx = parseInt(e.key, 10) - 1;
            pick(idx);
            return;
          }
        }}
        placeholder="输入拼音 (如: nihao 或 ni3hao3)"
        className="w-full p-2 border rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-seal/30"
      />
      <div className="min-h-[2rem] p-2 bg-paper-deep rounded border text-lg">
        {committed}
        {buffer && <span className="text-seal ml-1">|{buffer}</span>}
        {!committed && !buffer && (
          <span className="text-ink-faint text-sm">在上方输入拼音，选择候选字</span>
        )}
      </div>
      {candidates.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {candidates.map((c, i) => (
            <button
              key={c.char + i}
              type="button"
              onClick={() => pick(i)}
              className="px-3 py-1 border rounded hover:bg-seal/10 text-base"
            >
              <span className="text-ink-faint mr-1 text-xs">{i + 1}</span>
              {c.char}
            </button>
          ))}
        </div>
      )}
      <div className="flex gap-2">
        <ReadAloudButton text={committed} label="🔊 朗读" />
        <button
          type="button"
          onClick={() => navigator.clipboard.writeText(committed)}
          className="px-3 py-1.5 text-sm border rounded hover:bg-paper-deep"
          disabled={!committed}
        >
          复制
        </button>
        <button
          type="button"
          onClick={clear}
          className="px-3 py-1.5 text-sm border rounded hover:bg-paper-deep"
        >
          清空
        </button>
      </div>
    </div>
  );
}

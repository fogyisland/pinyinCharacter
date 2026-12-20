'use client';

import { useState } from 'react';
import type { SutraChunkText } from '@/lib/sutra-types';
import { useSutraReading } from '@/lib/use-sutra-reading';
import { ReadAloudButton } from '@/components/ReadAloudButton';
import { PrintButton } from '@/components/common/PrintButton';
import { SaveAsWorksheetButton } from './SaveAsWorksheetButton';
import { SutraReadingClient } from './SutraReadingClient';
import { SutraCopyView } from '@/components/sutra/SutraCopyView';
import { SutraScrollView } from '@/components/sutra/SutraScrollView';

interface Props {
  sutraId: number;
  sutraSlug: string;
  sutraTitle: string;
  chunk: SutraChunkText;
  userId: number | null;
  isLoggedIn: boolean;
}

/** 抄经的三种形态：普通阅读 / 逐字抄写 / 焚香滚动观经。 */
type CopyMode = 'off' | 'char' | 'scroll';

export function SutraRightColumn({ sutraId, sutraSlug, sutraTitle, chunk, userId, isLoggedIn: _isLoggedIn }: Props) {
  const [copyMode, setCopyMode] = useState<CopyMode>('off');
  const [reading] = useSutraReading();
  const buttons = [
    ['off', '阅读'],
    ['char', '逐字抄写'],
    ['scroll', '焚香观经'],
  ] as const;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-2 worksheet-no-print">
        <div className="flex flex-wrap items-center gap-2">
          {buttons.map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setCopyMode(key)}
              aria-pressed={copyMode === key}
              className={
                'rounded-md border px-3 py-1.5 text-sm transition-colors ' +
                (copyMode === key
                  ? 'border-seal bg-seal text-white'
                  : 'border-ink/20 text-ink-soft hover:bg-ink/5')
              }
            >
              {label}
            </button>
          ))}
        </div>
        {copyMode === 'off' && (
          <ReadAloudButton text={chunk.content.join('\n')} size="sm" variant="seal" />
        )}
      </div>
      <div className="card-paper p-5 sm:p-8 sutra-print-area">
        {copyMode === 'char' ? (
          <SutraCopyView
            key={chunk.id}
            chunk={chunk}
            sutraId={sutraId}
            sutraSlug={sutraSlug}
            userId={userId}
            reading={reading}
            onExit={() => setCopyMode('off')}
          />
        ) : copyMode === 'scroll' ? (
          <SutraScrollView
            key={chunk.id}
            chunk={chunk}
            sutraTitle={sutraTitle}
            onExit={() => setCopyMode('off')}
          />
        ) : (
          <SutraReadingClient chunk={chunk} />
        )}
      </div>
      {copyMode === 'off' && (
        <div className="worksheet-no-print flex flex-wrap items-center justify-center gap-3 mt-6">
          <PrintButton
            endpoint={`/api/sutra/${sutraSlug}/print`}
            sourceId={`${sutraSlug}#${chunk.id}`}
          />
          <SaveAsWorksheetButton id={sutraId} title={sutraTitle} chunk={chunk} />
        </div>
      )}
    </>
  );
}

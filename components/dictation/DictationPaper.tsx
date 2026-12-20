'use client';

import type { DictationItem } from '@/lib/dictation';
import { paginate } from '@/lib/dictation';
import type { CellStyle } from '@/lib/worksheet-types';
import { WorksheetCell } from '@/components/worksheet/WorksheetCell';

/**
 * One dictation paper: each item is a numbered group with an optional pinyin
 * line and one practice cell per character. Groups flow across the sheet and
 * wrap onto new visual lines, so ten single-character items print as a
 * compact grid instead of ten nearly-empty rows.
 *
 * The paper has two modes and the SAME item list feeds both:
 *
 *   `blank`  — the sheet the student writes on. The cells are empty; the
 *              model character is the answer and printing it would give it
 *              away.
 *   `answer` — the sheet the teacher checks against. The cells carry the
 *              pale model character (trace styling: light gray fill, red
 *              outline) and the pinyin line is always printed — an answer
 *              page without the reading is not an answer page.
 *
 * Numbering runs continuously through the whole list (12 items = 1..12),
 * so the answer page and the blank sheet always agree on which row is
 * which item.
 */
interface Props {
  items: DictationItem[];
  mode: 'blank' | 'answer';
  /** Print the pinyin line on the blank sheet (the answer page always prints it). */
  showPinyin?: boolean;
  /** 田字格 or 米字格; the paper is the pen tool's square/cross styles. */
  grid?: 'square' | 'cross';
  /** Cell side in px. */
  cellSize?: number;
  /** Print the name/date line. */
  showNameLine?: boolean;
}

/** The cell style a paper cell is drawn with (pen square / pen cross). */
function cellStyle(grid: 'square' | 'cross'): CellStyle {
  return grid === 'cross' ? 'pen-cross' : 'pen-square';
}

/**
 * The dictation paper.
 *
 * @param props the items, the mode and the paper options.
 */
export function DictationPaper({
  items,
  mode,
  showPinyin = false,
  grid = 'square',
  cellSize = 56,
  showNameLine = true,
}: Props) {
  const isAnswer = mode === 'answer';
  // The blank sheet prints the reading only when the teacher asked for
  // hints; the answer page always does.
  const printPinyin = isAnswer || showPinyin;
  const style = cellStyle(grid);
  // Ten rows fill one A4 sheet; further items go on their own sheets.
 // The page break is the CSS class the print block already knows.
  const pages = paginate(items);

  return (
    <div data-dictation-paper data-dictation-mode={mode} className="dictation-paper">
      {items.length === 0 ? (
        <p data-dictation-empty className="py-8 text-center text-sm text-ink-faint">
          还没有词条：先在上面选一批字或粘贴词表。
        </p>
      ) : (
        pages.map((page, pageIndex) => (
          <div
            key={pageIndex}
            data-dictation-page
            className={pageIndex < pages.length - 1 ? 'print-page-break mb-6' : ''}
          >
            {showNameLine ? (
              <div
                data-dictation-name-line
                className="mb-4 flex flex-wrap items-end justify-between gap-x-3 gap-y-2 border-b border-ink/20 pb-3 text-xs text-ink-soft"
              >
                <span>姓名：____________</span>
                <span>日期：____________</span>
                <span>得分：__________</span>
              </div>
            ) : null}

            {/* Items flow across the sheet instead of stacking one per line:
                ten single-character items used to print as ten rows of one
                cell each, which wasted the page. Each item stays a self-
                contained group (number + pinyin + its cells) and the groups
                wrap onto as many visual lines as the width allows. */}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
              {page.map((item, indexOnPage) => {
                // Numbering runs through the whole list, not per page:
                // the answer key and the sheet must agree on item 11.
                const number = pageIndex * 10 + indexOnPage + 1;
                return (
                  <div
                    key={`${item.word}-${number}`}
                    data-dictation-row
                    className="dictation-row inline-flex break-inside-avoid items-center gap-1.5"
                  >
                    <span
                      data-dictation-number
                      className="w-6 shrink-0 text-right text-sm tabular-nums text-ink-soft"
                    >
                      {number}.
                    </span>
                    {printPinyin && item.pinyin !== '' ? (
                      <span
                        data-dictation-pinyin
                        className="shrink-0 text-xs text-ink-faint"
                        style={{ fontFamily: 'var(--font-han-serif)' }}
                      >
                        {item.pinyin}
                      </span>
                    ) : null}
                    <div className="flex items-center gap-1">
                      {item.chars.map((char, cellIndex) => (
                        <span
                          key={`${char}-${cellIndex}`}
                          data-dictation-cell
                          data-dictation-char={isAnswer ? char : ''}
                          className="dictation-cell inline-block"
                        >
                          <WorksheetCell
                            char={isAnswer ? char : ''}
                            style={style}
                            size={cellSize}
                            fontFamily="kai"
                          />
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))
      )}
    </div>
  );
}

'use client';

import { Fragment, useMemo } from 'react';
import type { CellStyle, PaperSize, FontFamily } from '@/lib/worksheet-types';
import {
  generateLayout,
  getPresentation,
  linedHeightPx,
  fontFamilyLabel,
  fontFamilyCssVar,
  pageSizeFor,
  cellSizeFor,
  fourLinePrintableWidthPx,
} from '@/lib/worksheet-types';
import { WorksheetCell } from './WorksheetCell';
import { PrintButton } from '@/components/common/PrintButton';

// Host-only display for the printed page footer: strip protocol + path so
// the printed sheet shows e.g. "fogyisland.github.io" instead of the full
// URL. Mirrors PracticeTemplate.tsx (same env var, same fallback to brand).
// NEXT_PUBLIC_SITE_URL is set by the admin backend in production; in dev
// it is empty by design (per memory next-public-site-url-from-admin).
// Fall back to the brand name "字·韵" so the footer line is never empty.
function hostOf(raw: string): string {
  if (!raw) return '';
  try {
    return new URL(raw).host;
  } catch {
    return raw;
  }
}

interface BaseProps {
  title?: string;
  content: string[];
  cellStyle: CellStyle;
  paperSize: PaperSize;
  fontFamily: FontFamily;
  showHeader?: boolean;
  breakpoints?: Set<number>;
}

interface FormProps extends BaseProps {
  onBack: () => void;
  onSave: () => void;
  /** Open the "append this content to an existing worksheet" dialog. */
  onAppend?: () => void;
  saving: boolean;
  savedId?: number | null;
}

type Props = BaseProps | FormProps;

export function WorksheetPreview(props: Props) {
  const presentation = getPresentation(props.cellStyle);
  const isFourLine = presentation === 'four-line';
  // generateLayout walks the whole content and computes the page break
  // for every cell — memoized so a re-render (e.g. the save button
  // flipping to "saved") doesn't redo the work.
  const cells = useMemo(
    () => generateLayout(props.content, props.cellStyle, props.paperSize),
    [props.content, props.cellStyle, props.paperSize],
  );
  const isFormView = 'onBack' in props;
  const sizeClass = isFourLine ? '' : `worksheet-grid--${props.paperSize.toLowerCase()}`;
  // The four-line sheet is drawn in a box as wide as the paper's printable
  // area, so the rules reach the paper edge and the letters fit it. The
  // same number decides how many letters a row carries — one source for
  // both (lib/four-line-geometry.ts).
  const printableWidthPx = `${fourLinePrintableWidthPx(props.paperSize)}px`;
  const cellSize = isFourLine ? linedHeightPx(props.paperSize) : cellSizeFor(props.paperSize);
  // Footer line: source URL host (or brand name fallback) — same logic as
  // PracticeTemplate so the printed page is traceable back to the site.
  const siteHost = hostOf(process.env.NEXT_PUBLIC_SITE_URL ?? '') || '字·韵';

  return (
    <div>
      {/* Inline @page rule so the printed sheet actually uses the selected size. */}
      {/* ⚠️ The size comes from pageSizeFor(), NOT from the raw paperSize:
          `size: brush-12` is not a CSS keyword, so the browser drops the
          whole declaration and falls back to the printer default — the
          brush sheet stopped being an A4 page. pageSizeFor() maps the
          brush papers (a LAYOUT, not a paper size) onto A4. */}
      <style>{`@page { size: ${pageSizeFor(props.paperSize)}; margin: 1.5cm; }`}</style>

      {isFormView && props.showHeader !== false && (
        <div className="worksheet-no-print mb-4 flex items-center justify-between">
          <button
            type="button"
            onClick={props.onBack}
            className="rounded border px-3 py-1 hover:bg-paper-deep"
          >
            ← 返回修改
          </button>
          <div className="flex gap-2">
            {props.savedId ? (
              <PrintButton
                endpoint={`/api/worksheets/${props.savedId}/print`}
                label="打印"
                gate="multi_page"
              />
            ) : (
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded border px-3 py-1 hover:bg-paper-deep"
              >
                打印
              </button>
            )}
            <button
              type="button"
              onClick={props.onSave}
              disabled={props.saving}
              className="rounded bg-seal px-3 py-1 text-white hover:bg-seal/80 disabled:bg-ink/20"
            >
              {props.saving ? '保存中...' : '保存'}
            </button>
            {props.onAppend && (
              <button
                type="button"
                onClick={props.onAppend}
                disabled={props.saving}
                className="rounded border border-ink/30 px-3 py-1 hover:bg-paper-deep disabled:opacity-50"
              >
                追加到现有
              </button>
            )}
          </div>
        </div>
      )}

      {props.title && (
        <h1 className="worksheet-no-print mb-4 text-center text-2xl font-bold">{props.title}</h1>
      )}

      <div className="overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0">
        {isFourLine ? (
          // Header lives INSIDE .four-line-paper so the @media print
          // position:absolute reset moves header + rows + footer together.
          // Putting it outside (as a sibling of .four-line-paper) caused
          // the header to be left behind and hidden by
          // `body * { visibility: hidden }` (regression 2026-07-03).
          <div
            className="four-line-paper-wrapper mx-auto min-w-full sm:min-w-[640px] max-w-3xl print:min-w-0 py-10"
            // The wrapper carries the paper's printable width, so the rules
            // and the letters are drawn in a box that matches the paper
            // exactly. Without it the paper was capped at max-w-3xl on
            // every size: the A4 rules ran 43px past the page edge.
            //
            // No horizontal padding (py-10, not p-10): the row must span the
            // printable width edge to edge for the letters to fit — see
            // lib/four-line-geometry.ts. The @page margin provides the inset
            // in print; on screen the sheet is centred by mx-auto.
            style={{
              width: printableWidthPx,
              maxWidth: printableWidthPx,
            }}
          >
            <div className="four-line-paper">
              <div className="flex items-center justify-between border-b border-ink/20 pb-2 mb-3">
                <div className="flex items-center gap-2">
                  <img src="/logo.svg" alt="字·韵" width={24} height={24} className="h-6 w-6" />
                  <span className="font-kai text-base text-ink">字·韵</span>
                </div>
                <div className="text-sm text-ink-soft">
                  字体:{' '}
                  <span className="font-medium text-ink">{fontFamilyLabel(props.fontFamily)}</span>
                </div>
                <div className="text-xs text-ink-faint">公益网站，请多关注</div>
              </div>
              {cells.map((cell) => (
                <div key={cell.index} className="four-line-paper-row">
                  <div className="line line-1" />
                  <div className="line line-2" />
                  <div className="line line-3" />
                  <div className="line line-4" />
                  <span
                    className="text-content"
                    style={{ fontFamily: fontFamilyCssVar(props.fontFamily) }}
                  >
                    {cell.char}
                  </span>
                </div>
              ))}
              {siteHost && (
                <div className="text-center text-xs text-ink-faint mt-3 pt-2 border-t border-ink/10">
                  {siteHost}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div
            className={`worksheet-grid mx-auto grid min-w-full sm:min-w-[640px] max-w-3xl gap-2 print:min-w-0 ${sizeClass}`}
          >
            <div className="col-span-full flex items-center justify-between border-b border-ink/20 pb-2 mb-3">
              <div className="flex items-center gap-2">
                <img src="/logo.svg" alt="字·韵" width={24} height={24} className="h-6 w-6" />
                <span className="font-kai text-base text-ink">字·韵</span>
              </div>
              <div className="text-sm text-ink-soft">
                字体:{' '}
                <span className="font-medium text-ink">{fontFamilyLabel(props.fontFamily)}</span>
              </div>
              <div className="text-xs text-ink-faint">公益网站，请多关注</div>
            </div>
            {cells.map((cell) => (
              <Fragment key={cell.index}>
                {props.breakpoints?.has(cell.index) && (
                  <div
                    className="worksheet-cell-sep col-span-full text-center text-xs text-ink-faint py-1 print:hidden"
                    aria-hidden
                  >
                    · 句 ·
                  </div>
                )}
                <WorksheetCell
                  char={cell.char}
                  style={cell.style}
                  size={cellSize}
                  fontFamily={props.fontFamily}
                />
              </Fragment>
            ))}
            {siteHost && (
              <div className="col-span-full text-center text-xs text-ink-faint mt-3 pt-2 border-t border-ink/10">
                {siteHost}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

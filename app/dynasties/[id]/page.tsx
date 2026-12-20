import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { dynastyPeriods, findDynasty } from '../dynasty-data';
import { cultureExtra, eventExtra } from '../dynasties-enrichment';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return dynastyPeriods.flatMap((period) => period.eras.map((era) => ({ id: era.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = findDynasty(id);
  if (!found) return { title: '历史 · 字·韵' };
  return buildMetadata({
    title: `${found.era.name}（${found.era.range}）· 历史 · 字·韵`,
    description: `${found.era.summary} 都城、关键事件与文化线索。`,
    path: `/dynasties/${found.era.id}`,
    ogType: 'article',
    image: found.period.courtImage.src,
  });
}

export default async function DynastyDetailPage({ params }: Props) {
  const { id } = await params;
  const found = findDynasty(id);
  if (!found) notFound();
  const { era, period } = found;
  const periodIndex = dynastyPeriods.findIndex((item) => item.id === period.id);
  const eraIndex = period.eras.findIndex((item) => item.id === era.id);
  const prevEra = period.eras[eraIndex - 1] ?? null;
  const nextEra = period.eras[eraIndex + 1] ?? null;
  const extraEvent = eventExtra(era.id);

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/dynasties" className="hover:text-seal">
            历史
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/dynasties#${period.id}`} className="hover:text-seal">
            {period.label}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{era.name}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-kai text-sm tracking-widest text-seal">
            <span>第 {String(periodIndex + 1).padStart(2, '0')} 期 · {period.label}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{era.range}</span>
          </div>
          <h1>{era.name}</h1>
          <p>{era.summary}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={period.courtImage.src}
            alt={period.courtImage.alt}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {period.courtImage.caption}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="facts-title">
              <h2 id="facts-title" className="font-kai text-3xl text-ink">
                基本信息
              </h2>
              <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">年代</dt>
                  <dd className="text-sm leading-7 tabular-nums text-ink-soft">{era.range}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">都城</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{era.capital}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">关键词</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{era.keyword}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">代表人物</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{era.figures.join('、')}</dd>
                </div>
              </dl>
            </section>

            <section aria-labelledby="events-title">
              <h2 id="events-title" className="font-kai text-3xl text-ink">
                关键事件
              </h2>
              <ol className="mt-5 space-y-3">
                {era.events.map((event, index) => (
                  <li key={event} className="flex gap-3 border-b border-ink/10 pb-3 last:border-b-0">
                    <span aria-hidden="true" className="font-kai text-sm text-seal">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm leading-7 text-ink-soft">{event}</span>
                  </li>
                ))}
                {extraEvent && (
                  <li key={extraEvent} className="flex gap-3 border-b border-ink/10 pb-3 last:border-b-0">
                    <span aria-hidden="true" className="font-kai text-sm text-seal">
                      {String(era.events.length + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm leading-7 text-ink-soft">{extraEvent}</span>
                  </li>
                )}
              </ol>
            </section>

            <section aria-labelledby="culture-title">
              <h2 id="culture-title" className="font-kai text-3xl text-ink">
                文字与文化
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {era.culture}
              </p>
              {cultureExtra(era.id) && (
                <p className="mt-4 text-base leading-8 text-ink-soft">{cultureExtra(era.id)}</p>
              )}
            </section>

            {era.clue && (
              <Link href={era.clue.href} className="btn-seal text-sm">
                {era.clue.label} →
              </Link>
            )}
          </div>

          <aside aria-label="同分期其他朝代" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">{period.label} · 其他朝代</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {period.eras
                .filter((item) => item.id !== era.id)
                .map((item) => (
                  <li key={item.id}>
                    <Link
                      href={`/dynasties/${item.id}`}
                      className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal"
                    >
                      <span>{item.name}</span>
                      <span className="shrink-0 font-kai text-xs text-ink-faint tabular-nums">
                        {item.range}
                      </span>
                    </Link>
                  </li>
                ))}
            </ul>

            <nav aria-label="相邻朝代" className="mt-6 flex flex-wrap gap-3 text-sm">
              {prevEra && (
                <Link href={`/dynasties/${prevEra.id}`} className="text-ink-soft hover:text-seal">
                  ← {prevEra.name}
                </Link>
              )}
              {nextEra && (
                <Link href={`/dynasties/${nextEra.id}`} className="text-ink-soft hover:text-seal">
                  {nextEra.name} →
                </Link>
              )}
            </nav>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/dynasties" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回朝代时间线
          </Link>
          <Link href="/guochao" className="text-ink-soft hover:text-seal">
            看国潮栏目 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

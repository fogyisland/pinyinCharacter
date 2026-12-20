import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { dynastyCount, dynastyPeriods } from './dynasty-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '历史 · 中国朝代时间线 · 字·韵',
    description:
      '从上古传说时代到当代，按七个分期梳理二十四个朝代节点：年代、都城、关键事件、代表人物与文字文化线索，每个朝代都有独立详情页。',
    path: '/dynasties',
    ogType: 'website',
  });
}

export default function DynastiesPage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            七个分期 · {dynastyCount} 个节点 · 从上古至今
          </div>
          <h1>历史 · 朝代时间线</h1>
          <p>
            按时间顺序从上古读到当代。每个节点给出通行的年代区间、一句话概括，以及一条接回本站栏目的文化线索：字怎么变、诗怎么写、古籍怎么读。
          </p>
        </header>

        <nav
          id="dynasty-index"
          aria-label="朝代分期目录"
          className="mb-12 scroll-mt-6 border-y-2 border-ink/30 py-4"
        >
          <div className="mb-3 font-kai text-xs tracking-[0.3em] text-ink-faint">
            目录 · 选一个分期进入
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {dynastyPeriods.map((period, index) => (
              <a
                key={period.id}
                href={`#${period.id}`}
                className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
              >
                <span aria-hidden="true" className="mr-2 font-kai text-xs text-ink-faint">
                  0{index + 1}
                </span>
                {period.label}
              </a>
            ))}
          </div>
        </nav>

        {dynastyPeriods.map((period, periodIndex) => (
          <section
            key={period.id}
            id={period.id}
            aria-labelledby={`${period.id}-title`}
            className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
          >
            <div className="mb-8 flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <span aria-hidden="true" className="font-kai text-sm tracking-widest text-seal">
                {String(periodIndex + 1).padStart(2, '0')}
              </span>
              <h2 id={`${period.id}-title`} className="font-kai text-3xl text-ink sm:text-4xl">
                {period.label}
              </h2>
              <p className="max-w-2xl text-xs leading-6 text-ink-faint">{period.note}</p>
            </div>

            <div className="mb-10 grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
              <ol className="border-l-2 border-ink/20">
                {period.eras.map((era) => (
                  <li
                    key={era.id}
                    className="relative border-b border-ink/10 pb-10 pl-6 last:border-b-0 last:pb-0 sm:pl-8"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[7px] top-2 size-3 rounded-full border-2 border-ink bg-paper"
                    />
                    <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                      <span className="font-kai text-sm tabular-nums text-seal">{era.range}</span>
                      <h3 className="font-kai text-2xl text-ink">{era.name}</h3>
                      <span className="border border-ink/15 bg-paper-soft px-2 py-0.5 font-kai text-xs text-ink-soft">
                        {era.keyword}
                      </span>
                    </div>
                    <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-soft">{era.summary}</p>
                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink-faint">
                      <span>都城：{era.capital}</span>
                      <span>代表人物：{era.figures.slice(0, 4).join('、')}</span>
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-4">
                      <Link
                        href={`/dynasties/${era.id}`}
                        className="inline-flex min-h-11 items-center text-sm text-seal underline decoration-seal/40 underline-offset-8 hover:decoration-seal"
                      >
                        读这一朝 →
                      </Link>
                      {era.clue && (
                        <Link
                          href={era.clue.href}
                          className="inline-flex min-h-11 items-center text-sm text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
                        >
                          {era.clue.label}
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ol>

              {/* 该分期代表性朝堂建筑 */}
              <figure className="card-paper overflow-hidden p-3">
                <Image
                  src={period.courtImage.src}
                  alt={period.courtImage.alt}
                  width={1200}
                  height={900}
                  sizes="(min-width: 1024px) 20rem, 100vw"
                  loading="lazy"
                  className="h-auto w-full rounded-sm"
                />
                <figcaption className="mt-3 text-center font-kai text-sm text-ink-soft">
                  {period.courtImage.caption}
                </figcaption>
              </figure>
            </div>
          </section>
        ))}

        <footer className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <a href="#dynasty-index" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            返回分期目录
          </a>
          <Link href="/guochao" className="text-ink-soft hover:text-seal">
            接着看国潮栏目 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

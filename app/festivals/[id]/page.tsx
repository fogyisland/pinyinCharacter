import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { festivalList } from '../festivals-data';
import {
  FESTIVAL_QUOTE_EXTRA,
  customNote,
  originExtra,
} from '../festivals-enrichment';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return festivalList.map((festival) => ({ id: festival.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const festival = festivalList.find((item) => item.id === id);
  if (!festival) return { title: '节日 · 字·韵' };
  return buildMetadata({
    title: `${festival.name} · 传统节日 · 字·韵`,
    description: `${festival.date}，${festival.summary} 起源、习俗与相关诗词。`,
    path: `/festivals/${festival.id}`,
    ogType: 'article',
    image: festival.image.src,
  });
}

export default async function FestivalDetailPage({ params }: Props) {
  const { id } = await params;
  const festival = festivalList.find((item) => item.id === id);
  if (!festival) notFound();
  const quote = festival.quote ?? FESTIVAL_QUOTE_EXTRA[festival.id];
  const extraOrigin = originExtra(festival.id);

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/festivals" className="hover:text-seal">
            传统节日
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{festival.name}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">{festival.date}</div>
          <h1>{festival.name}</h1>
          <p>{festival.summary}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={festival.image.src}
            alt={festival.image.alt}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {festival.image.caption}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="origin-title">
              <h2 id="origin-title" className="font-kai text-3xl text-ink">
                起源与演变
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {festival.origin}
              </p>
              {extraOrigin && (
                <p className="mt-4 text-base leading-8 text-ink-soft">{extraOrigin}</p>
              )}
            </section>

            <section aria-labelledby="customs-title">
              <h2 id="customs-title" className="font-kai text-3xl text-ink">
                主要习俗
              </h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {festival.customs.map((custom, index) => (
                  <li
                    key={custom}
                    className="border-t-2 border-ink/25 bg-paper-soft px-4 py-3 text-sm text-ink-soft"
                  >
                    <span className="font-kai text-base text-ink">{custom}</span>
                    {customNote(festival.id, index) && (
                      <span className="mt-1 block text-xs leading-6 text-ink-soft">
                        {customNote(festival.id, index)}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {quote && (
              <section
                aria-labelledby="quote-title"
                className="border-l-4 border-seal/60 bg-paper-soft px-6 py-5"
              >
                <h2 id="quote-title" className="font-kai text-lg text-seal">
                  诗文里的{festival.name}
                </h2>
                <blockquote className="mt-3 font-kai text-xl leading-9 text-ink">
                  {quote.text}
                </blockquote>
                <p className="mt-3 text-sm text-ink-soft">——{quote.source}</p>
                {quote.href && (
                  <Link
                    href={quote.href}
                    className="mt-3 inline-flex min-h-11 items-center text-sm text-seal underline decoration-seal/40 underline-offset-8 hover:decoration-seal"
                  >
                    读原文 →
                  </Link>
                )}
              </section>
            )}
          </div>

          <aside aria-label="其他节日" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">岁时一览</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {festivalList.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/festivals/${item.id}`}
                    aria-current={item.id === festival.id ? 'page' : undefined}
                    className="flex min-h-11 items-baseline justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:text-seal aria-[current=page]:font-medium"
                  >
                    <span>{item.name}</span>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">{item.date}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/festivals" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回节日总览
          </Link>
          <Link href="/culture" className="text-ink-soft hover:text-seal">
            继续读传统文化 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

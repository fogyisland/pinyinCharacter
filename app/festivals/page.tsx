import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { festivalList } from './festivals-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '传统节日 · 字·韵',
    description:
      '从春节、元宵到清明、端午、七夕、中秋、重阳、冬至，按岁时顺序收录十六个中国传统节日，每个节日都有独立页面，介绍起源、习俗与相关诗词。',
    path: '/festivals',
    ogType: 'website',
  });
}

export default function FestivalsPage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            岁时 · {festivalList.length} 个节日 · 一岁一礼
          </div>
          <h1>传统节日</h1>
          <p>
            节日是时间的刻度。这里按一年的大致顺序收录传统节日，从春节的爆竹到冬至的一阳来复；每个节日都有独立页面，讲它的起源与演变、主要习俗，以及诗文里留下的那一点余韵。
          </p>
        </header>

        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {festivalList.map((festival, index) => (
            <li key={festival.id}>
              <Link
                href={`/festivals/${festival.id}`}
                className="card-paper group flex h-full flex-col overflow-hidden p-0"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={festival.image.src}
                    alt={festival.image.alt}
                    width={1200}
                    height={900}
                    sizes="(min-width: 1024px) 24rem, (min-width: 640px) 50vw, 100vw"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 bg-ink/80 px-2 py-0.5 font-kai text-xs text-paper-soft">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <div className="flex items-baseline justify-between gap-3">
                    <h2 className="font-kai text-2xl text-ink group-hover:text-seal">{festival.name}</h2>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">{festival.date}</span>
                  </div>
                  <p className="mt-2 flex-1 text-sm leading-7 text-ink-soft">{festival.summary}</p>
                  <span className="mt-3 inline-flex min-h-11 items-center font-kai text-sm text-seal">
                    读起源与习俗 →
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ol>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/culture" className="text-ink-soft hover:text-seal">
            回到传统文化 →
          </Link>
          <Link href="/dynasties" className="text-ink-soft hover:text-seal">
            看历史朝代时间线 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

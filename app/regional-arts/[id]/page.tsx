import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { regionalArtCount, regionGroups, artImage } from '../regional-arts-data';
import type { ArtCategory } from '../data/types';
import { developmentExtra } from '../regional-arts-enrichment';

const CATEGORY_ORDER: readonly ArtCategory[] = ['戏曲', '曲艺', '乐舞', '民俗技艺'];

interface Props {
  params: Promise<{ id: string }>;
}

function findArt(id: string) {
  for (const group of regionGroups) {
    const art = group.arts.find((item) => item.id === id);
    if (art) return { art, group };
  }
  return null;
}

// Rendered on demand: prerendering all 47 detail pages adds build cost.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = findArt(id);
  if (!found) return { title: '各地技艺 · 字·韵' };
  return buildMetadata({
    title: `${found.art.name} · ${found.art.region} · 字·韵`,
    description: `${found.art.intro} 起源、发展与代表剧目。`,
    path: `/regional-arts/${found.art.id}`,
    ogType: 'article',
    image: artImage(found.art).src,
  });
}

export default async function RegionalArtDetailPage({ params }: Props) {
  const { id } = await params;
  const found = findArt(id);
  if (!found) notFound();
  const { art, group } = found;
  const siblings = group.arts.filter((item) => item.id !== art.id);

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/regional-arts" className="hover:text-seal">
            各地技艺
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/regional-arts#${group.id}`} className="hover:text-seal">
            {group.label}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{art.name}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 flex flex-wrap items-center gap-3 font-kai text-sm tracking-widest text-seal">
            <span>{group.label}</span>
            <span aria-hidden="true">·</span>
            <span>{art.category}</span>
          </div>
          <h1>{art.name}</h1>
          <p>{art.intro}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={artImage(art).src}
            alt={artImage(art).alt}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {artImage(art).caption}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="origin-title">
              <h2 id="origin-title" className="font-kai text-3xl text-ink">
                起源
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">{art.origin}</p>
            </section>

            <section aria-labelledby="development-title">
              <h2 id="development-title" className="font-kai text-3xl text-ink">
                发展
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {art.development}
              </p>
              <p className="mt-4 text-base leading-8 text-ink-soft">{developmentExtra(art)}</p>
            </section>

            <section aria-labelledby="detail-title">
              <h2 id="detail-title" className="font-kai text-3xl text-ink">
                代表与传承
              </h2>
              <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">地域</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{art.region}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">门类</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{art.category}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">代表剧目</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{art.representative}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">非遗级别</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{art.status}</dd>
                </div>
              </dl>
            </section>
          </div>

          <aside aria-label="同区域其他技艺" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">{group.label} · 其他技艺</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {siblings.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/regional-arts/${item.id}`}
                    className="flex min-h-11 items-baseline justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal"
                  >
                    <span>{item.name}</span>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">{item.category}</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-ink/10 pt-4 text-sm">
              <p className="text-ink-faint">
                本栏目共收录 {regionalArtCount} 项各地技艺，按{' '}
                {CATEGORY_ORDER.join('、')} 四类整理。
              </p>
            </div>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/regional-arts" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回各地技艺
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

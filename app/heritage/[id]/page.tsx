import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import {
  categoryOf,
  findHeritage,
  heritageCategories,
  heritageImage,
  itemsByCategory,
} from '../heritage-data';
import { heritageExtraParagraphs } from '../heritage-enrichment';

interface Props {
  params: Promise<{ id: string }>;
}

// Rendered on demand: prerendering all 126 detail pages is the single
// largest source of build-time CPU/memory on this site.
export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const item = findHeritage(id);
  if (!item) return { title: '非遗 · 字·韵' };
  const category = categoryOf(item.category);
  return buildMetadata({
    title: `${item.name} · ${category.label} · 字·韵`,
    description: `${item.intro} ${item.origin.slice(0, 80)}`,
    path: `/heritage/${item.id}`,
    ogType: 'article',
    image: heritageImage(item).src,
  });
}

export default async function HeritageDetailPage({ params }: Props) {
  const { id } = await params;
  const item = findHeritage(id);
  if (!item) notFound();
  const category = categoryOf(item.category);
  const illustration = heritageImage(item);
  const siblings = itemsByCategory(item.category).filter((entry) => entry.id !== item.id);
  const categoryIndex = heritageCategories.findIndex((entry) => entry.id === item.category);

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/heritage" className="hover:text-seal">
            非遗
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/heritage#${item.category}`} className="hover:text-seal">
            {category.label}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{item.name}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-kai text-sm tracking-widest text-seal">
            <span>第 {String(categoryIndex + 1).padStart(2, '0')} 门 · {category.label}</span>
            <span aria-hidden="true">·</span>
            <span>{item.level}</span>
          </div>
          <h1>{item.name}</h1>
          <p>{item.intro}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={illustration.src}
            alt={illustration.alt}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {illustration.caption}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="origin-title">
              <h2 id="origin-title" className="font-kai text-3xl text-ink">
                源流
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">{item.origin}</p>
            </section>

            <section aria-labelledby="technique-title">
              <h2 id="technique-title" className="font-kai text-3xl text-ink">
                技艺与特征
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {item.technique}
              </p>
            </section>

            <section aria-labelledby="status-title">
              <h2 id="status-title" className="font-kai text-3xl text-ink">
                传承与现状
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">{item.status}</p>
              <div className="mt-5 space-y-4">
                {heritageExtraParagraphs(item).map((paragraph) => (
                  <p key={paragraph} className="text-base leading-8 text-ink-soft">
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            <section aria-labelledby="facts-title">
              <h2 id="facts-title" className="font-kai text-3xl text-ink">
                名录信息
              </h2>
              <dl className="mt-5 divide-y divide-ink/10 border-y border-ink/10">
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">门类</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{category.label}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">主要流传地</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{item.region}</dd>
                </div>
                <div className="grid gap-1 py-3 sm:grid-cols-[7rem_1fr] sm:gap-4">
                  <dt className="font-kai text-sm text-ink-faint">名录级别</dt>
                  <dd className="text-sm leading-7 text-ink-soft">{item.level}</dd>
                </div>
              </dl>
            </section>

            {item.link && (
              <Link
                href={item.link.href}
                className="btn-seal text-sm"
              >
                {item.link.label} →
              </Link>
            )}
          </div>

          <aside aria-label="同门类其他项目" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">{category.label} · 其他项目</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {siblings.map((entry) => (
                <li key={entry.id}>
                  <Link
                    href={`/heritage/${entry.id}`}
                    className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal"
                  >
                    <span>{entry.name}</span>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">{entry.region}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/heritage" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回非遗总览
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

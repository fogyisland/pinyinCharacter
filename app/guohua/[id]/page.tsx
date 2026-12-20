import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { findGuohuaDetail, guohuaDetailViews } from '../guohua-details';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return guohuaDetailViews.map((view) => ({ id: view.id }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const detail = findGuohuaDetail(id);
  if (!detail) return { title: '国画 · 字·韵' };
  return buildMetadata({
    title: `${detail.title} · 国画 · 字·韵`,
    description: detail.overview.slice(0, 150),
    path: `/guohua/${detail.id}`,
    ogType: 'article',
    image: detail.image.src,
  });
}

export default async function GuohuaDetailPage({ params }: Props) {
  const { id } = await params;
  const detail = findGuohuaDetail(id);
  if (!detail) notFound();

  const index = guohuaDetailViews.findIndex((view) => view.id === detail.id);
  const previous = guohuaDetailViews[index - 1];
  const next = guohuaDetailViews[index + 1];
  const eraViews = guohuaDetailViews.filter((view) => view.kind === 'era');
  const traitViews = guohuaDetailViews.filter((view) => view.kind === 'trait');

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/guohua" className="hover:text-seal">
            国画
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{detail.title}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">{detail.eyebrow}</div>
          <h1>{detail.title}</h1>
          <p>{detail.overview}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={detail.image.src}
            alt={detail.image.alt}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            国风气韵示意图 · {detail.title}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            {detail.sections.map((section, sectionIndex) => (
              <section key={section.heading} aria-labelledby={`section-${sectionIndex}`}>
                <h2 id={`section-${sectionIndex}`} className="font-kai text-2xl text-ink sm:text-3xl">
                  <span aria-hidden="true" className="mr-3 text-seal/50">
                    {String(sectionIndex + 1).padStart(2, '0')}
                  </span>
                  {section.heading}
                </h2>
                <div className="mt-5 space-y-5">
                  {section.paragraphs.map((paragraph) => (
                    <p key={paragraph} className="text-base leading-9 text-ink-soft">
                      {paragraph}
                    </p>
                  ))}
                </div>
                {section.quote && (
                  <blockquote className="mt-6 border-l-4 border-seal/60 bg-paper-soft px-5 py-4">
                    <p className="font-kai text-lg leading-8 text-ink">「{section.quote.text}」</p>
                    <footer className="mt-2 text-xs text-ink-faint">——{section.quote.source}</footer>
                    {section.quote.note && (
                      <p className="mt-2 text-xs leading-6 text-ink-soft">{section.quote.note}</p>
                    )}
                  </blockquote>
                )}
              </section>
            ))}

            <section aria-label="关键词" className="border-t border-ink/15 pt-6">
              <h2 className="mb-4 font-kai text-lg text-ink">关键词</h2>
              <ul className="flex flex-wrap gap-2">
                {detail.tags.map((tag) => (
                  <li
                    key={tag}
                    className="rounded-sm border border-seal/30 bg-seal/5 px-3 py-1 font-kai text-sm text-seal"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </section>
          </div>

          <aside aria-label="国画全部条目" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">历代画脉</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {eraViews.map((view) => (
                <li key={view.id}>
                  <Link
                    href={`/guohua/${view.id}`}
                    aria-current={view.id === detail.id ? 'page' : undefined}
                    className="flex min-h-11 items-baseline justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:font-medium aria-[current=page]:text-seal"
                  >
                    <span>{view.title}</span>
                    <span aria-hidden="true" className="shrink-0 font-kai text-xs text-ink-faint">
                      {view.eyebrow.replace('年', '')}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            <h2 className="mt-8 font-kai text-xl text-ink">国漫新声</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {traitViews.map((view) => (
                <li key={view.id}>
                  <Link
                    href={`/guohua/${view.id}`}
                    aria-current={view.id === detail.id ? 'page' : undefined}
                    className="flex min-h-11 items-baseline justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:font-medium aria-[current=page]:text-seal"
                  >
                    <span>{view.title}</span>
                    <span aria-hidden="true" className="shrink-0 font-kai text-xs text-ink-faint">
                      {view.eyebrow}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </aside>
        </div>

        <nav aria-label="上一篇下一篇" className="mt-12 grid gap-4 border-t border-ink/20 pt-6 sm:grid-cols-2">
          {previous ? (
            <Link href={`/guohua/${previous.id}`} className="group text-sm text-ink-soft hover:text-seal">
              <span className="block font-kai text-xs text-ink-faint">← 上一篇</span>
              <span className="mt-1 block font-kai text-lg group-hover:text-seal">{previous.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next && (
            <Link
              href={`/guohua/${next.id}`}
              className="group text-right text-sm text-ink-soft hover:text-seal"
            >
              <span className="block font-kai text-xs text-ink-faint">下一篇 →</span>
              <span className="mt-1 block font-kai text-lg group-hover:text-seal">{next.title}</span>
            </Link>
          )}
        </nav>

        <footer className="mt-10 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/guohua" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回国画总览
          </Link>
          <Link href="/guochao" className="text-ink-soft hover:text-seal">
            接着看国潮 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

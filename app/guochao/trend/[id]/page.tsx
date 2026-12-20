import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { findTrend, guochaoTrendGroups } from '../../guochao-trends';

interface Props {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  return guochaoTrendGroups.flatMap((group) => group.trends.map((trend) => ({ id: trend.id })));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const found = findTrend(id);
  if (!found) return { title: '国潮 · 字·韵' };
  return buildMetadata({
    title: `${found.trend.name} · 国潮 · 字·韵`,
    description: `${found.trend.summary} ${found.trend.why}`,
    path: `/guochao/trend/${found.trend.id}`,
    ogType: 'article',
    image: found.trend.image.src,
  });
}

export default async function GuochaoTrendPage({ params }: Props) {
  const { id } = await params;
  const found = findTrend(id);
  if (!found) notFound();
  const { trend, group } = found;
  const siblings = group.trends.filter((item) => item.id !== trend.id);

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/guochao" className="hover:text-seal">
            国潮
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/guochao#trends`} className="hover:text-seal">
            当下流行
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">{trend.name}</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            {group.label} · 当下国潮
          </div>
          <h1>{trend.name}</h1>
          <p>{trend.summary}</p>
        </header>

        <figure className="mb-12 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={trend.image.src}
            alt={trend.image.alt}
            width={1100}
            height={825}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {trend.image.caption}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0 space-y-12">
            <section aria-labelledby="detail-title">
              <h2 id="detail-title" className="font-kai text-3xl text-ink">
                它今天长什么样
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {trend.detail}
              </p>
            </section>

            <section aria-labelledby="examples-title">
              <h2 id="examples-title" className="font-kai text-3xl text-ink">
                常见的样子
              </h2>
              <ul className="mt-5 flex flex-wrap gap-2">
                {trend.examples.map((example) => (
                  <li
                    key={example}
                    className="border border-ink/15 bg-paper-soft px-3 py-1.5 font-kai text-sm text-ink"
                  >
                    {example}
                  </li>
                ))}
              </ul>
            </section>

            <section aria-labelledby="why-title" className="border-l-4 border-seal/60 bg-paper-soft px-6 py-5">
              <h2 id="why-title" className="font-kai text-lg text-seal">
                为什么流行
              </h2>
              <p className="mt-3 text-base leading-8 text-ink-soft">{trend.why}</p>
            </section>

            <section aria-labelledby="start-title">
              <h2 id="start-title" className="font-kai text-3xl text-ink">
                从哪看起
              </h2>
              <ol className="mt-5 space-y-3">
                {trend.start.map((step, index) => (
                  <li key={step} className="flex gap-3 border-b border-ink/10 pb-3 last:border-b-0">
                    <span aria-hidden="true" className="font-kai text-sm text-seal">
                      {String(index + 1).padStart(2, '0')}
                    </span>
                    <span className="text-sm leading-7 text-ink-soft">{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section aria-labelledby="links-title" className="border-t border-ink/15 pt-6">
              <h2 id="links-title" className="font-kai text-2xl text-ink">
                站内延伸
              </h2>
              <div className="mt-4 flex flex-wrap gap-3">
                {trend.links.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    className="btn-seal text-sm"
                  >
                    {link.label} →
                  </Link>
                ))}
              </div>
            </section>
          </div>

          <aside aria-label="同场景其他方向" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">「{group.label}」的其他方向</h2>
            <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {siblings.map((item) => (
                <li key={item.id}>
                  <Link
                    href={`/guochao/trend/${item.id}`}
                    className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm text-ink-soft hover:text-seal"
                  >
                    <span>{item.name}</span>
                    <span className="shrink-0 font-kai text-xs text-ink-faint">→</span>
                  </Link>
                </li>
              ))}
            </ul>
            <div className="mt-6 border-t border-ink/10 pt-4 text-sm">
              <Link href="/guochao#trends" className="text-ink-soft hover:text-seal">
                返回「当下流行」总览 →
              </Link>
            </div>
          </aside>
        </div>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <Link href="/guochao" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            ← 返回国潮
          </Link>
          <Link href="/dynasties" className="text-ink-soft hover:text-seal">
            看历史时间线 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { readings } from '../../../readings';
import { findTopic, topicImage } from '../../../topics';
import { readingExtra } from '../../../culture-enrichment';

interface Props {
  params: Promise<{ topicId: string; index: string }>;
}

export async function generateStaticParams() {
  return Object.entries(readings).flatMap(([topicId, list]) =>
    list.map((_reading, index) => ({ topicId, index: String(index) })),
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { topicId, index } = await params;
  const topic = findTopic(topicId);
  const reading = topic ? readings[topic.id as keyof typeof readings]?.[Number(index)] : undefined;
  if (!topic || !reading) return { title: '传统文化 · 字·韵' };
  return buildMetadata({
    title: `${reading.title} · ${topic.title} · 字·韵`,
    description: `${reading.quote} —— ${reading.note.slice(0, 80)}`,
    path: `/culture/reading/${topic.id}/${index}`,
    ogType: 'article',
    image: topicImage(topic.id),
  });
}

export default async function CultureReadingPage({ params }: Props) {
  const { topicId, index } = await params;
  const topic = findTopic(topicId);
  if (!topic) notFound();
  const list = readings[topic.id as keyof typeof readings];
  if (!list) notFound();
  const position = Number(index);
  if (!Number.isInteger(position) || position < 0 || position >= list.length) notFound();
  const reading = list[position];

  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <nav aria-label="面包屑" className="mb-8 flex flex-wrap items-center gap-2 text-sm text-ink-faint">
          <Link href="/culture" className="hover:text-seal">
            传统文化
          </Link>
          <span aria-hidden="true">/</span>
          <Link href={`/culture/${topic.id}`} className="hover:text-seal">
            {topic.title}
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-ink-soft">经典导读</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            {topic.title} · 经典导读 {String(position + 1).padStart(2, '0')}
          </div>
          <h1>{reading.title}</h1>
        </header>

        <figure className="mb-10 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src={topicImage(topic.id)}
            alt={`${topic.title}工笔插画`}
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
          <figcaption className="border-t border-ink/10 bg-paper-soft px-4 py-3 text-center font-kai text-sm text-ink-soft">
            {topic.title} · {topic.subtitle}
          </figcaption>
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0">
            <blockquote className="border-l-[3px] border-seal pl-5 font-kai text-2xl leading-relaxed text-ink sm:text-3xl">
              {reading.quote}
            </blockquote>
            <p className="mt-4 text-sm text-ink-faint">——{reading.source}</p>

            <section aria-labelledby="reading-note" className="mt-10">
              <h2 id="reading-note" className="font-kai text-3xl text-ink">
                导读
              </h2>
              <p className="mt-4 whitespace-pre-line text-base leading-8 text-ink-soft">
                {reading.note}
              </p>
              {readingExtra(reading.title) && (
                <p className="mt-4 text-base leading-8 text-ink-soft">
                  {readingExtra(reading.title)}
                </p>
              )}
            </section>

            <div className="mt-10 flex flex-wrap items-center gap-4 border-t border-ink/15 pt-6">
              <Link
                href={reading.href}
                className="btn-seal text-sm"
              >
                读原文 · {reading.source}
              </Link>
              <Link href={`/culture/${topic.id}`} className="text-sm text-ink-soft underline underline-offset-4">
                返回{topic.title}
              </Link>
            </div>
          </div>

          <aside aria-label="同主题导读" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">{topic.title} · 全部导读</h2>
            <ol className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {list.map((item, itemIndex) => (
                <li key={item.title}>
                  <Link
                    href={`/culture/reading/${topic.id}/${itemIndex}`}
                    aria-current={itemIndex === position ? 'page' : undefined}
                    className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:font-medium aria-[current=page]:text-seal"
                  >
                    <span aria-hidden="true" className="font-kai text-xs text-ink-faint">
                      {String(itemIndex + 1).padStart(2, '0')}
                    </span>
                    {item.title}
                  </Link>
                </li>
              ))}
            </ol>
          </aside>
        </div>
      </PageContainer>
      <Footer />
    </>
  );
}

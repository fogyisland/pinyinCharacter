import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { quickReferences } from '../../culture-facts';
import { quickRefNoteExtra } from '../../culture-enrichment';

interface Props {
  params: Promise<{ index: string }>;
}

export async function generateStaticParams() {
  return quickReferences.map((_ref, index) => ({ index: String(index) }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { index } = await params;
  const ref = quickReferences[Number(index)];
  if (!ref) return { title: '传统文化 · 字·韵' };
  return buildMetadata({
    title: `${ref.label} · 国学常识速查 · 字·韵`,
    description: `${ref.note} ${ref.items.join('、')}`,
    path: `/culture/reference/${index}`,
    ogType: 'article',
    image: '/images/culture/reference-banner.webp',
  });
}

export default async function CultureReferencePage({ params }: Props) {
  const { index } = await params;
  const position = Number(index);
  if (!Number.isInteger(position) || position < 0 || position >= quickReferences.length) notFound();
  const ref = quickReferences[position];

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
          <span className="text-ink-soft">国学常识速查</span>
        </nav>

        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            国学常识速查 {String(position + 1).padStart(2, '0')}
          </div>
          <h1>{ref.label}</h1>
          <p>{ref.note}</p>
          {quickRefNoteExtra(ref.label) && (
            <p className="mt-3 text-sm leading-7 text-ink-soft">{quickRefNoteExtra(ref.label)}</p>
          )}
        </header>

        <figure className="mb-10 overflow-hidden rounded-sm border border-ink/10">
          <Image
            src="/images/culture/reference-banner.webp"
            alt="国学典籍与文房器物工笔插画"
            width={1200}
            height={900}
            sizes="(min-width: 1024px) 64rem, 100vw"
            priority
            className="h-auto w-full"
          />
        </figure>

        <div className="grid gap-12 lg:grid-cols-[1fr_18rem] lg:items-start">
          <div className="min-w-0">
            <section aria-labelledby="ref-items">
              <h2 id="ref-items" className="font-kai text-3xl text-ink">
                {ref.label}
              </h2>
              <ul className="mt-5 flex flex-wrap gap-2.5">
                {ref.items.map((item) => (
                  <li
                    key={item}
                    className="border border-ink/15 bg-paper-soft px-3 py-1.5 font-kai text-base text-ink"
                  >
                    {item}
                  </li>
                ))}
              </ul>
              <p className="mt-5 text-base leading-8 text-ink-soft">{ref.note}</p>
            </section>

            <div className="mt-10 border-t border-ink/15 pt-6 text-sm">
              <Link href="/culture" className="text-ink-soft underline underline-offset-4">
                返回传统文化
              </Link>
            </div>
          </div>

          <aside aria-label="其他速查" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-xl text-ink">全部速查</h2>
            <ol className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
              {quickReferences.map((item, itemIndex) => (
                <li key={item.label}>
                  <Link
                    href={`/culture/reference/${itemIndex}`}
                    aria-current={itemIndex === position ? 'page' : undefined}
                    className="flex min-h-11 items-center gap-3 py-2 text-sm text-ink-soft hover:text-seal aria-[current=page]:font-medium aria-[current=page]:text-seal"
                  >
                    <span aria-hidden="true" className="font-kai text-xs text-ink-faint">
                      {String(itemIndex + 1).padStart(2, '0')}
                    </span>
                    {item.label}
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

import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { regionalArtCount, regionGroups, artImage } from './regional-arts-data';
import type { ArtCategory } from './data/types';

const CATEGORY_ORDER: readonly ArtCategory[] = ['戏曲', '曲艺', '乐舞', '民俗技艺'];

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '各地技艺 · 字·韵',
    description:
      '按华北、东北、华东、华中、华南、西南、西北七大区域，收录京剧、越剧、黄梅戏、川剧变脸、秦腔、藏戏、木卡姆等各地特色戏曲、曲艺、乐舞与民俗技艺，每项都有独立详情页与配图。',
    path: '/regional-arts',
    ogType: 'website',
  });
}

export default function RegionalArtsPage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            七大区域 · {regionalArtCount} 项 · 戏台 · 曲艺 · 乐舞 · 民俗
          </div>
          <h1>各地技艺</h1>
          <p>
            一方水土养一方戏。从京剧的唱念做打到川剧的变脸，从越剧的婉转到秦腔的高亢，从苏州评弹的吴侬软语到侗族大歌的多声部合唱——按地区把各地最有代表性的表演与技艺收在一起。每一项都可点进独立页面，读它的起源与发展。
          </p>
        </header>

        <section aria-labelledby="featured-title" className="mb-16">
          <div className="mb-6 flex items-baseline gap-5">
            <h2 id="featured-title" className="shrink-0 font-kai text-3xl text-ink sm:text-4xl">
              精选剧目
            </h2>
            <span
              aria-hidden="true"
              className="h-px grow bg-gradient-to-r from-ink/30 to-transparent"
            />
          </div>
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {regionGroups
              .flatMap((group) => group.arts)
              .slice(0, 8)
              .map((art) => (
                <li key={art.id}>
                  <Link
                    href={`/regional-arts/${art.id}`}
                    className="card-paper group flex h-full flex-col overflow-hidden p-0"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden">
                      <Image
                        src={`/images/regional-arts/featured/${art.id}.webp`}
                        alt={artImage(art).alt}
                        width={1000}
                        height={750}
                        sizes="(min-width: 1024px) 18rem, (min-width: 640px) 50vw, 100vw"
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    </div>
                    <div className="p-3">
                      <h3 className="font-kai text-lg text-ink group-hover:text-seal">{art.name}</h3>
                      <p className="mt-1 text-xs text-ink-faint">
                        {art.region} · {art.category}
                      </p>
                    </div>
                  </Link>
                </li>
              ))}
          </ul>
        </section>
        <nav
          id="region-index"
          aria-label="区域目录"
          className="mb-12 scroll-mt-6 border-y-2 border-ink/30 py-4"
        >
          <div className="mb-3 font-kai text-xs tracking-[0.3em] text-ink-faint">
            目录 · 选一个区域进入
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {regionGroups.map((group) => (
              <a
                key={group.id}
                href={`#${group.id}`}
                className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
              >
                {group.label}
              </a>
            ))}
          </div>
        </nav>

        <section aria-label="门类图例" className="mb-12">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-soft">
            <span className="font-kai text-xs tracking-widest text-ink-faint">门类</span>
            {CATEGORY_ORDER.map((category) => (
              <span key={category} className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 rounded-full bg-seal/70" />
                {category}
              </span>
            ))}
          </div>
        </section>

        {regionGroups.map((group) => (
          <section
            key={group.id}
            id={group.id}
            aria-labelledby={`${group.id}-title`}
            className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
          >
            <div className="mb-8 flex flex-wrap items-baseline gap-x-5 gap-y-2">
              <h2 id={`${group.id}-title`} className="font-kai text-3xl text-ink sm:text-4xl">
                {group.label}
              </h2>
              <p className="max-w-2xl text-xs leading-6 text-ink-faint">{group.note}</p>
            </div>

            {CATEGORY_ORDER.map((category) => {
              const arts = group.arts.filter((art) => art.category === category);
              if (arts.length === 0) return null;
              return (
                <div key={category} className="mb-8 last:mb-0">
                  <h3 className="mb-4 font-kai text-sm tracking-widest text-seal">{category}</h3>
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {arts.map((art) => (
                      <li key={art.id}>
                        <Link
                          href={`/regional-arts/${art.id}`}
                          className="card-paper group flex h-full flex-col overflow-hidden p-0"
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden">
                            <Image
                              src={artImage(art).src}
                              alt={artImage(art).alt}
                              width={1000}
                              height={750}
                              sizes="(min-width: 1280px) 24rem, (min-width: 640px) 50vw, 100vw"
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <div className="flex items-baseline justify-between gap-3">
                              <h4 className="font-kai text-xl text-ink group-hover:text-seal">{art.name}</h4>
                              <span className="shrink-0 font-kai text-xs text-ink-faint">{art.region}</span>
                            </div>
                            <p className="mt-2 line-clamp-3 flex-1 text-sm leading-7 text-ink-soft">
                              {art.intro}
                            </p>
                            <span className="mt-2 text-xs text-ink-faint">{art.status}</span>
                          </div>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        ))}

        <footer className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <a href="#region-index" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            返回区域目录
          </a>
          <Link href="/culture" className="text-ink-soft hover:text-seal">
            回到传统文化栏目 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

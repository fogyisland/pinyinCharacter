import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import {
  guohuaBridge,
  guohuaCount,
  guomanTraits,
  paintingEras,
  paintingGenres,
  paintingTechniques,
} from './guohua-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '国画 · 字·韵',
    description:
      '从先秦帛画到元明清写意，梳理历代国画的特点；再看传统笔墨如何流入今天的国漫，形成东方美学的新表达。',
    path: '/guohua',
    ogType: 'website',
  });
}

/** 章节标题的统一样式：序号 + 标题 + 一条渐隐的细线。 */
function SectionHeading({ ordinal, title, id }: { ordinal: string; title: string; id: string }) {
  return (
    <div className="mb-8 grid items-end gap-4 sm:grid-cols-[auto_1fr] sm:gap-8">
      <span aria-hidden="true" className="font-kai text-5xl leading-none text-seal/25">
        {ordinal}
      </span>
      <div className="flex items-end gap-4">
        <h2 id={id} className="font-kai text-3xl text-ink sm:text-4xl">
          {title}
        </h2>
        <span aria-hidden="true" className="mb-2 hidden h-px grow bg-gradient-to-r from-ink/30 to-transparent sm:block" />
      </div>
    </div>
  );
}

export default function GuohuaPage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            历代画脉 · {guohuaCount} 个主题 · 从帛画到国漫
          </div>
          <h1>国画</h1>
          <p>
            一根线，从帛画走到壁画，从文人案头走到今日的动画银幕。看历代国画如何立意、造境、传神，
            又怎样在国漫里重生。
          </p>
        </header>

        {/* 题辞与印章：整页唯一的一处「重音」。 */}
        <section className="mb-14 grid items-center gap-8 lg:grid-cols-[1fr_16rem]">
          <div>
            <p className="font-kai text-2xl leading-relaxed text-ink sm:text-3xl">
              以线为骨，以墨为韵；计白当黑，以少胜多。
            </p>
            <p className="mt-4 max-w-2xl text-sm leading-8 text-ink-soft">
              国画不追求把对象复刻到纸上，而是借笔墨写出心中的气象。谢赫标举「气韵生动」，
              苏轼说「诗画一律」，赵孟頫主张「书画同源」——这些主张横跨千年，至今仍在国产动画的
              线条、构图与留白里回响。
            </p>
          </div>
          <div className="relative mx-auto grid size-40 place-items-center bg-seal font-kai text-7xl text-paper-soft shadow-paper-lg sm:size-44">
            <span aria-hidden="true" style={{ transform: 'rotate(-4deg)' }}>
              画
            </span>
          </div>
        </section>

        {/* 页内目录 */}
        <nav
          id="guohua-index"
          aria-label="国画栏目目录"
          className="mb-12 scroll-mt-6 border-y-2 border-ink/30 py-4"
        >
          <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-ink-soft">
            <li>
              <a href="#eras" className="hover:text-seal">
                历代画脉
              </a>
            </li>
            <li>
              <a href="#guoman" className="hover:text-seal">
                国漫新声
              </a>
            </li>
            <li>
              <a href="#bridge" className="hover:text-seal">
                古法与今用
              </a>
            </li>
            <li>
              <a href="#genres" className="hover:text-seal">
                画科与笔法
              </a>
            </li>
          </ul>
        </nav>

        {/* 历代国画 */}
        <section
          id="eras"
          aria-labelledby="eras-title"
          className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
        >
          <SectionHeading ordinal="壹" title="历代画脉" id="eras-title" />
          <p className="mb-8 max-w-3xl text-sm leading-8 text-ink-soft">
            每个时代都给国画留下了一种看世界的方式：汉的朴拙、晋的清逸、唐的富丽、宋的深远、
            元的疏淡、明清的纵横。沿着这条线读下去，就读懂了国漫美学的来处。点击图片可读长文。
          </p>
          <ol className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {paintingEras.map((era) => (
              <li key={era.id}>
                <Link
                  href={`/guohua/${era.id}`}
                  aria-label={`阅读${era.dynasty}的国画特点`}
                  className="card-paper group flex h-full flex-col overflow-hidden"
                >
                <div className="relative aspect-[4/3] w-full overflow-hidden">
                  <Image
                    src={era.image.src}
                    alt={era.image.alt}
                    width={1200}
                    height={900}
                    sizes="(min-width: 1280px) 24rem, (min-width: 640px) 50vw, 100vw"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute left-3 top-3 rounded bg-ink/80 px-2 py-1 font-kai text-sm text-paper-soft">
                    {era.ordinal}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-4 sm:p-5">
                  <h3 className="font-kai text-xl text-ink group-hover:text-seal">{era.dynasty}</h3>
                  <p className="mt-1 text-xs tracking-wider text-ink-faint">{era.period}</p>
                  <p className="mt-3 text-sm leading-7 text-ink-soft">{era.summary}</p>
                  <ul className="mt-4 space-y-2 text-sm leading-6 text-ink-soft">
                    {era.traits.map((trait) => (
                      <li key={trait} className="flex gap-2">
                        <span aria-hidden="true" className="mt-2.5 size-1 shrink-0 rounded-full bg-seal/60" />
                        <span>{trait}</span>
                      </li>
                    ))}
                  </ul>
                  <dl className="mt-4 space-y-1 border-t border-ink/10 pt-3 text-xs leading-6 text-ink-soft">
                    <div>
                      <dt className="inline text-ink-faint">代表画家 · </dt>
                      <dd className="inline">{era.masters}</dd>
                    </div>
                    <div>
                      <dt className="inline text-ink-faint">传世作品 · </dt>
                      <dd className="inline">{era.works}</dd>
                    </div>
                  </dl>
                  <p className="mt-auto pt-4 font-kai text-sm text-seal">
                    → {era.legacy}
                    <span className="mt-1 block text-xs text-ink-faint group-hover:text-seal">点击阅读长文 →</span>
                  </p>
                </div>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {/* 当前国漫 */}
        <section
          id="guoman"
          aria-labelledby="guoman-title"
          className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
        >
          <SectionHeading ordinal="贰" title="国漫新声" id="guoman-title" />
          <p className="mb-8 max-w-3xl text-sm leading-8 text-ink-soft">
            今天的国漫不再把传统当作贴片，而是把国画的线条、色彩、空间与叙事，整套地转成动画语言。
            四项特性，恰是古法在新媒介里的延伸。点击图片可读长文。
          </p>
          <ul className="grid gap-6 sm:grid-cols-2">
            {guomanTraits.map((trait) => (
              <li key={trait.id}>
                <Link
                  href={`/guohua/${trait.id}`}
                  aria-label={`阅读${trait.title}`}
                  className="card-paper group flex h-full flex-col overflow-hidden"
                >
                <div className="relative aspect-[16/9] w-full overflow-hidden">
                  <Image
                    src={trait.image.src}
                    alt={trait.image.alt}
                    width={1200}
                    height={675}
                    sizes="(min-width: 640px) 50vw, 100vw"
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                  <span className="absolute right-3 top-3 rounded bg-ink/80 px-2 py-1 text-xs text-paper-soft">
                    {trait.subtitle}
                  </span>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-baseline gap-3">
                    <span aria-hidden="true" className="font-kai text-2xl text-seal/60">
                      {trait.ordinal}
                    </span>
                    <h3 className="font-kai text-xl text-ink group-hover:text-seal sm:text-2xl">
                      {trait.title}
                    </h3>
                  </div>
                  <p className="mt-3 text-sm leading-7 text-ink-soft">{trait.summary}</p>
                  <ul className="mt-4 space-y-2 text-sm leading-6 text-ink-soft">
                    {trait.points.map((point) => (
                      <li key={point} className="flex gap-2">
                        <span aria-hidden="true" className="mt-2.5 size-1 shrink-0 rounded-full bg-seal/60" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-auto border-t border-ink/10 pt-4 text-xs leading-6 text-ink-faint">
                    <span className="text-ink-soft">可观作品 · </span>
                    {trait.examples}
                    <span className="mt-1 block text-ink-soft group-hover:text-seal">点击阅读长文 →</span>
                  </p>
                </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>

        {/* 古法与今用 */}
        <section
          id="bridge"
          aria-labelledby="bridge-title"
          className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
        >
          <SectionHeading ordinal="叁" title="古法与今用" id="bridge-title" />
          <p className="mb-8 max-w-3xl text-sm leading-8 text-ink-soft">
            看一下国画的六条古法如何变成国漫的六种做法。它们不是比喻，而是可以直接在分镜、线稿、
            色彩与叙事中找到的对应关系。
          </p>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {guohuaBridge.map((item, index) => (
              <li key={item.id} className="border-t-2 border-ink/30 bg-paper-soft p-5">
                <div className="flex items-center gap-3 font-kai text-lg text-ink">
                  <span className="text-seal">{item.ancient}</span>
                  <span aria-hidden="true" className="text-ink-faint">
                    →
                  </span>
                  <span>{item.modern}</span>
                </div>
                <p className="mt-3 text-sm leading-7 text-ink-soft">{item.note}</p>
                <span aria-hidden="true" className="mt-4 block text-xs text-ink-faint">
                  {String(index + 1).padStart(2, '0')}
                </span>
              </li>
            ))}
          </ul>
        </section>

        {/* 画科与笔法 */}
        <section
          id="genres"
          aria-labelledby="genres-title"
          className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
        >
          <SectionHeading ordinal="肆" title="画科与笔法" id="genres-title" />
          <p className="mb-6 text-sm leading-8 text-ink-soft">
            题材分三科，用笔分三路。看懂这组对照，再看国漫的人物、场景与动作设计，会有另一重眼光。
          </p>
          <h3 className="mb-4 font-kai text-lg text-ink">三大画科</h3>
          <ul className="mb-10 grid gap-4 sm:grid-cols-3">
            {paintingGenres.map((genre) => (
              <li key={genre.id} className="border-t-2 border-ink/30 bg-paper-soft p-5">
                <h4 className="font-kai text-xl text-ink">{genre.name}</h4>
                <p className="mt-1 font-kai text-sm text-seal">{genre.essence}</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft">{genre.note}</p>
              </li>
            ))}
          </ul>
          <h3 className="mb-4 font-kai text-lg text-ink">三种笔法</h3>
          <ul className="grid gap-4 sm:grid-cols-3">
            {paintingTechniques.map((technique) => (
              <li key={technique.id} className="border-t-2 border-ink/30 bg-paper-soft p-5">
                <h4 className="font-kai text-xl text-ink">{technique.name}</h4>
                <p className="mt-1 font-kai text-sm text-seal">{technique.essence}</p>
                <p className="mt-3 text-sm leading-7 text-ink-soft">{technique.note}</p>
              </li>
            ))}
          </ul>
        </section>

        {/* 栏目互链 */}
        <footer className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <a href="#guohua-index" className="text-ink-soft hover:text-seal">
            返回栏目目录
          </a>
          <nav aria-label="相关栏目" className="flex flex-wrap gap-4">
            <Link href="/guochao" className="text-ink-soft hover:text-seal">
              接着看国潮 →
            </Link>
            <Link href="/heritage" className="text-ink-soft hover:text-seal">
              非遗 →
            </Link>
            <Link href="/culture" className="text-ink-soft hover:text-seal">
              传统文化 →
            </Link>
          </nav>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

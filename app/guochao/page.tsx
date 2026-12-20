import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import { attireGallery, guochaoFacets, traditionalColors } from './guochao-data';
import {
  guochaoCities,
  guochaoTimeline,
  guochaoTrendCount,
  guochaoTrendGroups,
} from './guochao-trends';
import { cityExtra, colorExtra, facetExtra, timelineExtra } from './guochao-enrichment';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '国潮 · 字·韵',
    description:
      '从文字与书法、传统色、纹样器物到舞台与屏幕，并收录新中式穿搭、汉服日常、博物馆文创、国潮美妆、茶饮、国风游戏与城市国潮等当下流行方向。',
    path: '/guochao',
    ogType: 'website',
  });
}

export default function GuochaoPage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            四个切面 · 十种当下流行 · 一份色卡 · 一张地图
          </div>
          <h1>国潮</h1>
          <p>
            国潮不是把传统纹样贴在现代商品上，而是把文字、色彩、器物与叙事转译成今天仍在使用的语言。这里先讲四个切面，再看十种正在流行的国潮方向，最后给出一份传统色卡与一张城市地图。
          </p>
        </header>

        <nav
          id="guochao-index"
          aria-label="国潮栏目目录"
          className="mb-12 scroll-mt-6 border-y-2 border-ink/30 py-4"
        >
          <div className="mb-3 font-kai text-xs tracking-[0.3em] text-ink-faint">
            目录 · 选一个切面进入
          </div>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            {guochaoFacets.map((facet) => (
              <a
                key={facet.id}
                href={`#${facet.id}`}
                className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
              >
                <span className="mr-2 font-kai text-xs text-ink-faint">{facet.ordinal}</span>
                {facet.title}
              </a>
            ))}
            <a
              href="#trends"
              className="inline-flex min-h-11 items-center px-2 font-kai text-lg text-seal underline decoration-seal/40 underline-offset-8 hover:decoration-seal"
            >
              当下流行
            </a>
            <a
              href="#colors"
              className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
            >
              传统色卡
            </a>
            <a
              href="#cities"
              className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
            >
              国潮地图
            </a>
            <a
              href="#moments"
              className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
            >
              几个节点
            </a>
          </div>
        </nav>

        {/* 一个记忆点：把"潮"字当作印章，其余保持安静 */}
        <section aria-label="国潮释义" className="mb-16 grid gap-6 border-b border-ink/15 pb-12 md:grid-cols-[12rem_1fr] md:items-center">
          <div className="flex justify-center md:justify-start">
            <div
              aria-hidden="true"
              className="grid size-36 place-items-center rounded-sm bg-seal font-kai text-7xl text-paper-soft shadow-paper-lg md:size-44 md:text-8xl"
            >
              潮
            </div>
          </div>
          <div>
            <h2 className="font-kai text-2xl text-ink sm:text-3xl">传统被重新使用，才叫潮流</h2>
            <p className="mt-4 max-w-3xl text-base leading-8 text-ink-soft">
              判断一件设计是不是国潮，不必看它用了多少龙纹。更可靠的办法是问三件事：它的元素有没有来处？它被用在了今天真实的生活场景里吗？普通人看得懂、用得上吗？看得懂，才有继续流传的机会。
            </p>
          </div>
        </section>

        {/* 正文 + 右侧历代服饰图集 */}
        <div className="grid gap-12 lg:grid-cols-[1fr_16rem] xl:grid-cols-[1fr_18rem] lg:gap-10">
          <div className="min-w-0">
            {/* 四个切面 */}
            {guochaoFacets.map((facet) => (
              <section
                key={facet.id}
                id={facet.id}
                aria-labelledby={`${facet.id}-title`}
                className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
              >
                <div className="mb-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                  <span aria-hidden="true" className="font-kai text-3xl text-seal/60">
                    {facet.ordinal}
                  </span>
                  <h2 id={`${facet.id}-title`} className="font-kai text-3xl text-ink sm:text-4xl">
                    {facet.title}
                  </h2>
                  <p className="font-kai text-sm tracking-wide text-ink-faint">{facet.subtitle}</p>
                </div>
                <p className="max-w-3xl text-base leading-8 text-ink-soft">{facet.description}</p>
                {facetExtra(facet.id) && (
                  <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-soft">
                    {facetExtra(facet.id)}
                  </p>
                )}
                <ul className="mt-6 flex flex-wrap gap-2">
                  {facet.examples.map((example) => (
                    <li
                      key={example}
                      className="border border-ink/15 bg-paper-soft px-3 py-1.5 font-kai text-sm text-ink"
                    >
                      {example}
                    </li>
                  ))}
                </ul>
                <Link
                  href={facet.link.href}
                  className="mt-5 inline-flex min-h-11 items-center font-kai text-sm text-seal underline decoration-seal/40 underline-offset-8 hover:decoration-seal"
                >
                  {facet.link.label} →
                </Link>
              </section>
            ))}

            {/* 当下流行 */}
            <section
              id="trends"
              aria-labelledby="trends-title"
              className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:pt-10"
            >
              <div className="mb-6 flex flex-wrap items-baseline gap-x-5 gap-y-1">
                <h2 id="trends-title" className="font-kai text-3xl text-ink sm:text-4xl">
                  当下流行
                </h2>
                <p className="font-kai text-sm tracking-wide text-ink-faint">
                  穿 · 用 · 看 · 游 · {guochaoTrendCount} 个方向
                </p>
              </div>
              <p className="max-w-3xl text-sm leading-7 text-ink-soft">
                国潮不是一个风格，而是一组正在发生的使用场景。下面按「穿、用、看、游」四类，记录当下最常见的方向：它们流行什么、为什么流行。
              </p>

              <div className="mt-8 space-y-10">
                {guochaoTrendGroups.map((group, groupIndex) => (
                  <div key={group.id}>
                    <div className="mb-4 flex items-baseline gap-4 border-b border-ink/15 pb-2">
                      <span aria-hidden="true" className="font-kai text-2xl text-seal/60">
                        {String(groupIndex + 1).padStart(2, '0')}
                      </span>
                      <h3 className="font-kai text-2xl text-ink">{group.label}</h3>
                      <span className="text-xs text-ink-faint">{group.note}</span>
                    </div>
                    <ul className="grid gap-4 sm:grid-cols-2">
                      {group.trends.map((trend) => (
                        <li key={trend.id}>
                          <Link
                            href={`/guochao/trend/${trend.id}`}
                            className="card-paper group flex h-full flex-col overflow-hidden p-0"
                          >
                          <div className="relative aspect-[4/3] w-full overflow-hidden">
                            <Image
                              src={trend.image.src}
                              alt={trend.image.alt}
                              width={1100}
                              height={825}
                              sizes="(min-width: 1024px) 22rem, 100vw"
                              loading="lazy"
                              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                            />
                          </div>
                          <div className="flex flex-1 flex-col p-4">
                            <h4 className="font-kai text-xl text-ink group-hover:text-seal">{trend.name}</h4>
                            <p className="mt-2 text-sm leading-7 text-ink-soft">{trend.summary}</p>
                            <p className="mt-2 flex flex-wrap gap-1.5">
                              {trend.examples.map((example) => (
                                <span
                                  key={example}
                                  className="border border-ink/15 bg-paper px-2 py-0.5 font-kai text-xs text-ink-soft"
                                >
                                  {example}
                                </span>
                              ))}
                            </p>
                            <p className="mt-3 border-t border-ink/10 pt-3 text-xs leading-6 text-seal">
                              为什么流行：{trend.why}
                            </p>
                            <span className="mt-2 inline-flex min-h-11 items-center font-kai text-xs text-seal">
                              读详细 →
                            </span>
                          </div>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </section>

            {/* 传统色卡 */}
            <section id="colors" aria-labelledby="colors-title" className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:pt-10">
              <h2 id="colors-title" className="font-kai text-3xl text-ink sm:text-4xl">
                传统色卡
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-soft">
                色卡只给出名字、色值与来处。把颜色放回它产生的器物与画面里，配色才有依据。
              </p>
              <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                {traditionalColors.map((color) => (
                  <li key={color.name} className="card-paper p-4">
                    <div
                      aria-hidden="true"
                      className="h-20 w-full rounded-sm border border-ink/10"
                      style={{ backgroundColor: color.hex }}
                    />
                    <div className="mt-4 flex items-baseline justify-between gap-3">
                      <h3 className="font-kai text-xl text-ink">{color.name}</h3>
                      <code className="font-mono text-xs text-ink-faint">{color.hex}</code>
                    </div>
                    <p className="mt-2 text-xs leading-6 text-ink-soft">{color.note}</p>
                    {colorExtra(color.name) && (
                      <p className="mt-2 text-xs leading-6 text-ink-faint">{colorExtra(color.name)}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {/* 国潮地图 */}
            <section
              id="cities"
              aria-labelledby="cities-title"
              className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:pt-10"
            >
              <h2 id="cities-title" className="font-kai text-3xl text-ink sm:text-4xl">
                国潮地图
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-soft">
                城市把历史场景重新组织成可游、可穿、可拍的街区。下面八座城市，是当下最常见的国潮目的地。
              </p>
              <ul className="mt-8 grid gap-3 sm:grid-cols-2">
                {guochaoCities.map((city) => (
                  <li
                    key={city.city}
                    className="border-t-2 border-ink/25 bg-paper-soft px-4 py-3"
                  >
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-kai text-lg text-ink">{city.city}</h3>
                      <span className="shrink-0 font-kai text-xs text-seal">{city.signature}</span>
                    </div>
                    <p className="mt-1.5 text-sm leading-7 text-ink-soft">{city.detail}</p>
                    {cityExtra(city.city) && (
                      <p className="mt-2 text-sm leading-7 text-ink-soft">{cityExtra(city.city)}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {/* 几个节点 */}
            <section id="moments" aria-labelledby="moments-title" className="mb-12 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:pt-10">
              <h2 id="moments-title" className="font-kai text-3xl text-ink sm:text-4xl">
                几个节点
              </h2>
              <p className="mt-3 max-w-3xl text-sm leading-7 text-ink-soft">
                国潮不是某一天突然出现的。下面按年份列出观察节点，从 2018 年品牌出海到 2024 年之后的日常化；要按朝代顺序读，可以接着看历史时间线。
              </p>
              <ol className="mt-8 border-l-2 border-ink/20">
                {guochaoTimeline.map((moment) => (
                  <li
                    key={moment.year + moment.title}
                    className="relative border-b border-ink/10 pb-8 pl-6 last:border-b-0 last:pb-0 sm:pl-8"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute -left-[7px] top-2 size-3 rounded-full border-2 border-ink bg-paper"
                    />
                    <div className="font-kai text-sm text-seal">{moment.year}</div>
                    <h3 className="mt-1 font-kai text-xl text-ink">{moment.title}</h3>
                    <p className="mt-2 max-w-3xl text-sm leading-7 text-ink-soft">{moment.description}</p>
                    {timelineExtra(moment.title) && (
                      <p className="mt-2 max-w-3xl text-sm leading-7 text-ink-soft">
                        {timelineExtra(moment.title)}
                      </p>
                    )}
                  </li>
                ))}
              </ol>
              <Link
                href="/dynasties"
                className="mt-6 inline-flex min-h-11 items-center text-sm text-seal underline decoration-seal/40 underline-offset-8 hover:decoration-seal"
              >
                按朝代顺序读历史时间线 →
              </Link>
            </section>
          </div>

          {/* 右侧：历代服饰图集（sticky 跟随滚动） */}
          <aside aria-label="历代服饰图集" className="lg:sticky lg:top-6 lg:self-start">
            <h2 className="font-kai text-2xl text-ink">历代服饰</h2>
            <p className="mt-2 text-xs leading-6 text-ink-soft">
              从商周到明清，一脉衣冠。图为工笔重彩插画，形制取其大意。
            </p>
            <ul className="mt-5 space-y-5">
              {attireGallery.map((item) => (
                <li key={item.era}>
                  <figure className="card-paper overflow-hidden p-2.5">
                    <Image
                      src={item.image}
                      alt={item.alt}
                      width={800}
                      height={1196}
                      sizes="(min-width: 1024px) 16rem, 50vw"
                      loading="lazy"
                      className="h-auto w-full rounded-sm"
                    />
                    <figcaption className="mt-2.5 flex items-baseline justify-between gap-2 px-1 pb-1">
                      <span className="font-kai text-base text-seal">{item.era}</span>
                      <span className="font-kai text-xs text-ink-faint">{item.caption}</span>
                    </figcaption>
                  </figure>
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </PageContainer>
      <Footer />
    </>
  );
}

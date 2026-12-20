import { Suspense } from 'react';
import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { buildMetadata } from '@/lib/seo/metadata';
import {
  heritageCategories,
  heritageCount,
  heritageImage,
  itemsByCategory,
} from './heritage-data';

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '非遗 · 字·韵',
    description:
      '按十大门类收录六十余项中国非物质文化遗产：从格萨尔、昆曲、京剧到剪纸、宣纸、龙泉青瓷、针灸与二十四节气，每项都有独立详情页，介绍源流、技艺与传承。',
    path: '/heritage',
    ogType: 'website',
  });
}

export default function HeritagePage() {
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <header className="publication-heading">
          <div className="mb-2 font-kai text-sm tracking-widest text-seal">
            十大门类 · {heritageCount} 项 · 人类非遗代表作与国家级非遗
          </div>
          <h1>非遗</h1>
          <p>
            非物质文化遗产不是陈列柜里的标本，而是仍在被使用的手艺、声音、戏台与节令。这里按十大门类收录六十余项代表性项目：每一项都说明它从哪来、怎么做、今天由谁在传。点进任一项，可以读到完整的源流与技艺介绍。
          </p>
        </header>

        <nav
          id="heritage-index"
          aria-label="非遗门类目录"
          className="mb-12 scroll-mt-6 border-y-2 border-ink/30 py-4"
        >
          <div className="mb-3 font-kai text-xs tracking-[0.3em] text-ink-faint">
            目录 · 选一个门类进入
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            {heritageCategories.map((category) => (
              <a
                key={category.id}
                href={`#${category.id}`}
                className="inline-flex min-h-11 items-center px-2 text-ink-soft underline decoration-ink/25 underline-offset-8 hover:text-seal"
              >
                <span className="mr-2 font-kai text-xs text-ink-faint">
                  {String(itemsByCategory(category.id).length).padStart(2, '0')}
                </span>
                {category.label}
              </a>
            ))}
          </div>
        </nav>

        {heritageCategories.map((category, categoryIndex) => {
          const items = itemsByCategory(category.id);
          if (items.length === 0) return null;
          return (
            <section
              key={category.id}
              id={category.id}
              aria-labelledby={`${category.id}-title`}
              className="mb-16 scroll-mt-6 border-t-2 border-ink/30 pt-8 sm:mb-20 sm:pt-10"
            >
              <div className="mb-8 grid items-end gap-4 sm:grid-cols-[auto_1fr] sm:gap-8">
                <span aria-hidden="true" className="font-kai text-5xl leading-none text-seal/25">
                  {String(categoryIndex + 1).padStart(2, '0')}
                </span>
                <div>
                  <h2 id={`${category.id}-title`} className="font-kai text-3xl text-ink sm:text-4xl">
                    {category.label}
                  </h2>
                  <p className="mt-1 max-w-2xl text-xs leading-6 text-ink-faint">{category.note}</p>
                </div>
              </div>

              <ul className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => {
                  const illustration = heritageImage(item);
                  return (
                    <li key={item.id}>
                      <Link
                        href={`/heritage/${item.id}`}
                        className="card-paper group flex h-full flex-col overflow-hidden p-0"
                      >
                        <div className="relative aspect-[4/3] w-full overflow-hidden">
                          <Image
                            src={illustration.src}
                            alt={illustration.alt}
                            width={1200}
                            height={900}
                            sizes="(min-width: 1280px) 24rem, (min-width: 640px) 50vw, 100vw"
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                          <span className="absolute left-3 top-3 bg-ink/80 px-2 py-0.5 font-kai text-xs text-paper-soft">
                            {item.level}
                          </span>
                        </div>
                        <div className="flex flex-1 flex-col p-4 sm:p-5">
                          <div className="flex items-baseline justify-between gap-3">
                            <h3 className="font-kai text-xl text-ink group-hover:text-seal">
                              {item.name}
                            </h3>
                            <span className="shrink-0 font-kai text-xs text-ink-faint">
                              {item.region}
                            </span>
                          </div>
                          <p className="mt-2 line-clamp-2 flex-1 text-sm leading-7 text-ink-soft">
                            {item.intro}
                          </p>
                          <span className="mt-3 inline-flex min-h-11 items-center text-xs text-seal">
                            读源流与技艺 →
                          </span>
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}

        <footer className="mb-8 flex flex-wrap items-center justify-between gap-4 border-t border-ink/20 pt-6 text-sm">
          <a href="#heritage-index" className="text-ink-soft underline underline-offset-4 hover:text-seal">
            返回门类目录
          </a>
          <Link href="/guochao" className="text-ink-soft hover:text-seal">
            接着看国潮栏目 →
          </Link>
        </footer>
      </PageContainer>
      <Footer />
    </>
  );
}

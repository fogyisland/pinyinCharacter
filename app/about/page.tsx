import { Suspense } from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import {
  BookOpen,
  GraduationCap,
  Mic,
  PenLine,
  ScrollText,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { PageContainer } from '@/components/common/PageContainer';
import { readAboutIntro, DEFAULT_INTRO } from '@/lib/about-config';
import { AboutIntro } from '@/components/about/AboutIntro';
import { GITHUB_REPO_URL, GITHUB_ISSUES_URL } from '@/lib/design';
import { getCurrentUserWithAdmin } from '@/lib/auth';
import { buildMetadata } from '@/lib/seo/metadata';

export const dynamic = 'force-dynamic';

/**
 * The author block. Kept as data so the page body stays readable and so a
 * future "contributors" list has one obvious place to grow.
 *
 * The GitHub account is the same one the repository lives under
 * (lib/design.ts → GITHUB_REPO_URL), which is why the profile link is
 * derived rather than written out a second time.
 */
const AUTHOR = {
  name: 'fogyisland',
  github: 'https://github.com/fogyisland',
  role: '作者 / 维护者',
};

/**
 * The site's capabilities, grouped the way the navigation is grouped.
 *
 * Each entry names a real route and says what the operator (or learner)
 * gets from it — an about page that lists feature names without saying
 * what they do is a table of contents, not an introduction.
 */
const FEATURE_GROUPS: {
  title: string;
  icon: typeof BookOpen;
  items: { href: string; label: string; detail: string }[];
}[] = [
  {
    title: '查字与读音',
    icon: BookOpen,
    items: [
      {
        href: '/dictionary',
        label: '字典',
        detail: '通用规范汉字表的字音、释义、部首、笔画与字源，逐字详情页可组词、看例句、查形近字。',
      },
      {
        href: '/rare-chars',
        label: '千字罕见库',
        detail: '生僻字的读音与释义，适合遇到读不出、打不出的字时来查。',
      },
      {
        href: '/pinyin',
        label: '字转拼音 / 拼音转字',
        detail: '带声调的整句互转，拼音转汉字支持输入码点选与整句智能解码。',
      },
    ],
  },
  {
    title: '写字与教学',
    icon: PenLine,
    items: [
      {
        href: '/worksheet',
        label: '字帖生成',
        detail: '田字格、米字格、毛笔格等多种格型，可选硬笔或毛笔字体，打印友好。',
      },
      {
        href: '/dictation',
        label: '听写练习',
        detail: '按 HSK 等级或成语选词自动注音出卷，也能当课堂工具逐条报听写。',
      },
      {
        href: '/classes',
        label: '班级与作业',
        detail: '老师建班、布置听写与字帖作业，学生加入班级后在线完成。',
      },
      {
        href: '/game',
        label: '识字游戏',
        detail: '按遗忘曲线安排复习：答对进阶，答错回到今天重新来过。',
      },
    ],
  },
  {
    title: '国学与阅读',
    icon: ScrollText,
    items: [
      {
        href: '/poetry',
        label: '古诗词',
        detail: '历代诗词选本，逐首注音，可生成字帖与打印稿。',
      },
      {
        href: '/ancient',
        label: '古籍',
        detail: '经典古籍全文，带拼音与分段阅读。',
      },
      {
        href: '/sutra',
        label: '佛经选读',
        detail: '分品块抄写模式，可记录抄经进度。',
      },
      {
        href: '/prosody',
        label: '声律案头',
        detail: '平水韵三十部全谱、对句谱、近体诗平仄校验与楹联对仗。',
      },
      {
        href: '/culture',
        label: '传统文化',
        detail: '岁时节令、礼仪民俗、历史人物、诸子百家、传统技艺五大主题。',
      },
    ],
  },
  {
    title: '更多',
    icon: Sparkles,
    items: [
      {
        href: '/idioms',
        label: '成语典故',
        detail: '按成语或释义检索，附出处与用法解读。',
      },
      {
        href: '/calligraphy',
        label: '书法入门',
        detail: '八堂习字课，从笔画、结构到临摹，范字可直接生成字帖。',
      },
      {
        href: '/guohua',
        label: '国画',
        detail: '六个时代的国画特点与当代国漫特性。',
      },
      {
        href: '/stories',
        label: '汉字故事',
        detail: '逐字的字源演变故事，一日一读。',
      },
    ],
  },
];

export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata({
    title: '关于 · 字·韵',
    description: '字·韵项目介绍、功能总览、作者与仓库地址。',
    path: '/about',
    ogType: 'website',
  });
}

export default async function AboutPage() {
  const cached = await readAboutIntro();
  const user = await getCurrentUserWithAdmin();
  const text = cached.text || DEFAULT_INTRO;
  const generatedAt = cached.generatedAt;
  const isAi = cached.isAi;
  return (
    <>
      <Suspense>
        <Header />
      </Suspense>
      <PageContainer>
        <div className="max-w-3xl mx-auto py-12 space-y-10">
          <div>
            <h1 className="text-3xl font-bold text-ink">关于字·韵</h1>
            <p className="mt-2 text-ink-soft">
              一个面向汉字学习者的公益工具站，免费、开源、无追踪。
            </p>
          </div>

          <AboutIntro
            initialText={text}
            initialGeneratedAt={generatedAt}
            isAi={isAi}
            isAdmin={!!user?.isAdmin}
          />

          {/* ---------- 功能总览 ---------- */}
          <section className="border-t border-paper-warm pt-6">
            <h2 className="text-lg font-semibold text-ink">功能总览</h2>
            <p className="mt-1 text-sm text-ink-soft">
              站点按用途分成四块：查字音、练写字、读国学、看故事。每一块都可以离线使用，不需要注册。
            </p>

            <div className="mt-5 space-y-6">
              {FEATURE_GROUPS.map((group) => {
                const Icon = group.icon;
                return (
                  <div key={group.title}>
                    <div className="flex items-center gap-2 text-sm font-medium text-ink">
                      <Icon className="h-4 w-4 text-seal" aria-hidden="true" />
                      {group.title}
                    </div>
                    <ul className="mt-2 space-y-2.5 border-l border-paper-warm pl-4">
                      {group.items.map((item) => (
                        <li key={item.href} className="text-sm leading-relaxed">
                          <Link
                            href={item.href}
                            className="font-medium text-seal hover:underline underline-offset-4"
                          >
                            {item.label}
                          </Link>
                          <span className="text-ink-soft"> — {item.detail}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-md border border-paper-warm bg-paper-soft p-3">
                <div className="flex items-center gap-1.5 text-xs text-ink-faint">
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  朗读与跟读
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  浏览器内置语音朗读；字典页可录音跟读，逐字判定对错与声调。
                </p>
              </div>
              <div className="rounded-md border border-paper-warm bg-paper-soft p-3">
                <div className="flex items-center gap-1.5 text-xs text-ink-faint">
                  <Mic className="h-3.5 w-3.5" aria-hidden="true" />
                  语音评测
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  配置云端语音服务后，可对录音做音节级打分并指出最弱的音素。
                </p>
              </div>
              <div className="rounded-md border border-paper-warm bg-paper-soft p-3">
                <div className="flex items-center gap-1.5 text-xs text-ink-faint">
                  <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                  儿童模式
                </div>
                <p className="mt-1 text-sm text-ink-soft">
                  默认开启，过滤拼音转字方向的不适宜内容，适合课堂与家庭使用。
                </p>
              </div>
            </div>
          </section>

          {/* ---------- 作者与仓库 ---------- */}
          <section className="border-t border-paper-warm pt-6">
            <h2 className="text-lg font-semibold text-ink">作者与仓库</h2>
            <dl className="mt-3 space-y-2.5 text-sm">
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink-faint">作者</dt>
                <dd className="text-ink">
                  {AUTHOR.name}
                  <span className="ml-1.5 text-ink-faint">（{AUTHOR.role}）</span>
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink-faint">GitHub</dt>
                <dd>
                  <a
                    href={AUTHOR.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-seal hover:underline underline-offset-4"
                  >
                    {AUTHOR.github}
                  </a>
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink-faint">仓库地址</dt>
                <dd>
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-seal hover:underline underline-offset-4"
                  >
                    {GITHUB_REPO_URL}
                  </a>
                  <span className="ml-1.5 text-ink-faint">（源代码、README、license）</span>
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink-faint">问题反馈</dt>
                <dd>
                  <a
                    href={GITHUB_ISSUES_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-seal hover:underline underline-offset-4"
                  >
                    {GITHUB_ISSUES_URL}
                  </a>
                  <span className="ml-1.5 text-ink-faint">（bug 反馈 / 功能建议）</span>
                </dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink-faint">技术栈</dt>
                <dd className="text-ink-soft">
                  Next.js 15（App Router）· React 19 · TypeScript · Tailwind CSS 4 · MySQL 8
                </dd>
              </div>
            </dl>
          </section>

          {/* ---------- 数据来源与版权 ---------- */}
          <section className="border-t border-paper-warm pt-6 space-y-2">
            <h2 className="text-lg font-semibold text-ink">数据来源与版权</h2>
            <p className="text-sm leading-relaxed text-ink-soft">
              字典数据来自《通用规范汉字表》与公开字库；佛经文本来自 CBETA 电子佛典；诗词、
              古籍、成语与国学条目整理自公有领域文献。各类数据版权归原作者所有，
              本站仅作教学与非商业用途的整理与呈现。
            </p>
            <p className="text-sm text-ink-soft">
              本站代码以{' '}
              <span className="font-medium text-ink">MIT License</span> 开源。
            </p>
          </section>

          <section className="border-t border-paper-warm pt-6">
            <h2 className="text-lg font-semibold text-ink">免责与边界</h2>
            <ul className="mt-2 space-y-1.5 text-sm leading-relaxed text-ink-soft">
              <li>· 站内所有工具免费使用，不设付费墙，不投放广告，不做用户画像追踪。</li>
              <li>· 读音与释义以所引权威字表为准，但仍可能存在疏漏，发现错误欢迎提交 issue。</li>
              <li>· 语音朗读依赖浏览器或云端服务，个别环境可能无声或音色不同。</li>
            </ul>
            <p className="mt-4 text-xs text-ink-faint">
              最后更新：
              {generatedAt ? new Date(generatedAt).toLocaleDateString('zh-CN') : '—'}
            </p>
          </section>
        </div>
      </PageContainer>
      <Footer />
    </>
  );
}

import { createFileRoute } from '@tanstack/react-router'
import {
  CheckCircle2,
  Database,
  Eye,
  ShieldCheck,
  Sparkles,
} from 'lucide-react'
import { SITE_NAME, SITE_SLOGAN } from '#/lib/site'

export const Route = createFileRoute('/about')({
  component: About,
})

function About() {
  const steps = [
    {
      num: '01',
      title: '多维信源自动化采集',
      icon: Database,
      content:
        '每天定时从官方技术博客（OpenAI、Anthropic、Google AI、GitHub 等）、全球权威科技媒体（TechCrunch、Ars Technica、Wired、MIT 科技评论等）、创新社区与产品榜单（Hacker News、Product Hunt、少数派、Hugging Face 论文等）采集一手候选条目。',
    },
    {
      num: '02',
      title: '非黑盒确定性初筛与聚类',
      icon: ShieldCheck,
      content:
        '条目进入候选池后，通过 URL 规范化、标题语义与关键实体去重，将多方报道聚类为同一热点事件。依据信源公信力权重、新鲜度衰减、社区热度（HN points / 评论数）与多源交叉印证频次进行多维打分。',
    },
    {
      num: '03',
      title: '智能提炼与可溯源呈现',
      icon: Sparkles,
      content:
        '精选热点由模型提取核心事实与关键信号，生成客观、去水化中文速览。每一篇摘要均附带原始报道链接及完整候选审计列表，绝不杜撰事实，保证出处可查可追溯。',
    },
    {
      num: '04',
      title: 'AI 封面与轻量极速架构',
      icon: Eye,
      content:
        '封面图采用 Gemini 等图像模型生成契合主题的极简艺术插图，支持 Cloudflare R2 对象存储托管，全站基于现代轻量前端与边缘部署，带来秒开阅读体验。',
    },
  ]

  return (
    <main className="mx-auto w-full max-w-5xl px-4 pb-12 pt-8 sm:px-6 lg:px-8">
      <section className="py-10 text-center sm:py-14">
        <h1 className="font-serif text-4xl font-bold text-slate-900 sm:text-5xl">
          筛选方法论
        </h1>
        <p className="mt-3 text-base text-slate-600">
          {SITE_NAME} · {SITE_SLOGAN}
        </p>
      </section>

      <div className="space-y-6">
        {steps.map((step) => {
          const Icon = step.icon
          return (
            <article
              key={step.num}
              className="rounded-3xl border border-emerald-200/60 bg-white p-6 shadow-sm transition hover:shadow-md sm:p-8"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-800 font-mono text-lg font-bold">
                  {step.num}
                </span>
                <div className="flex items-center gap-2">
                  <Icon size={20} className="text-emerald-700" />
                  <h2 className="text-xl font-bold text-slate-900 sm:text-2xl">
                    {step.title}
                  </h2>
                </div>
              </div>
              <p className="mt-4 leading-8 text-slate-700">{step.content}</p>
            </article>
          )
        })}

        <div className="rounded-3xl border border-emerald-300/60 bg-emerald-50/50 p-6 text-sm text-emerald-900 sm:p-8">
          <div className="flex items-center gap-2 font-semibold">
            <CheckCircle2 size={18} className="text-emerald-700" />
            <span>核心原则</span>
          </div>
          <p className="mt-2 leading-relaxed text-emerald-800/90">
            不接推广商单、拒绝夸张震惊体、不设繁琐邮箱订阅弹窗。让读者每天花 3
            分钟，即可掌握全球科技脉动与真实一手信息。
          </p>
        </div>
      </div>
    </main>
  )
}

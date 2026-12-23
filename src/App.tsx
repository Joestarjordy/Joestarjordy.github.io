import { useEffect, useRef, useState } from 'react'
import { AnimatePresence, animate, motion, useInView, type Variants } from 'framer-motion'
import { ArrowUpRight, BookOpen, Download, ExternalLink, Mail, MapPin, Code2, GraduationCap, Menu, X, Smartphone, Globe, FlaskConical, Layers, Wrench, Play, Bot, Loader2, CheckCircle2, AlertCircle, Languages, Sun, Moon } from 'lucide-react'
import Scene from './components/Scene'
import { cn } from './lib/cn'
import { submitContactMessage } from './lib/supabase'
import {
  profile, skills, stats, projects, experience, education, thesis, categories, type Category, type ResumeLang,
} from './data/portfolio'

const fadeUp: Variants = {
  hidden: { opacity: 0, y: 40 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', stiffness: 80, damping: 18 } },
}
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.12 } } }

const Reveal = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <motion.div
    variants={stagger}
    initial="hidden"
    whileInView="show"
    viewport={{ once: true, amount: 0.2 }}
    className={className}
  >
    {children}
  </motion.div>
)

function useTypewriter(words: string[]) {
  const [text, setText] = useState('')
  useEffect(() => {
    let w = 0, c = 0, del = false
    let timer: number
    const tick = () => {
      const word = words[w]
      c += del ? -1 : 1
      setText(word.slice(0, c))
      let delay = del ? 40 : 90
      if (!del && c === word.length) { del = true; delay = 1400 }
      else if (del && c === 0) { del = false; w = (w + 1) % words.length; delay = 300 }
      timer = window.setTimeout(tick, delay)
    }
    timer = window.setTimeout(tick, 600)
    return () => window.clearTimeout(timer)
  }, [words])
  return text
}

function CountUp({ to, suffix = '' }: { to: number; suffix?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [n, setN] = useState(0)
  useEffect(() => {
    if (!inView) return
    const c = animate(0, to, { duration: 1.6, ease: 'easeOut', onUpdate: (v) => setN(Math.round(v)) })
    return () => c.stop()
  }, [inView, to])
  return <span ref={ref}>{n}{suffix}</span>
}

const focusIcons = { mobile: Smartphone, web: Globe, ai: Bot, research: FlaskConical, support: Wrench, systems: Wrench }

type Project = (typeof projects)[number]

function ProjectCard({ p }: { p: Project }) {
  const ref = useRef<HTMLDivElement>(null)
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.92 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.92 }}
      transition={{ type: 'spring', stiffness: 160, damping: 20 }}
    >
      <div
        ref={ref}
        onMouseMove={(e) => {
          if (!window.matchMedia('(hover: hover)').matches) return
          const el = ref.current
          if (!el) return
          const r = el.getBoundingClientRect()
          const rx = ((e.clientY - r.top) / r.height - 0.5) * -10
          const ry = ((e.clientX - r.left) / r.width - 0.5) * 10
          el.style.transform = `perspective(900px) rotateX(${rx}deg) rotateY(${ry}deg)`
        }}
        onMouseLeave={() => {
          if (ref.current) ref.current.style.transform = 'perspective(900px) rotateX(0deg) rotateY(0deg)'
        }}
        style={{ transform: 'perspective(900px) rotateX(0deg) rotateY(0deg)', transition: 'transform .15s ease-out' }}
        className="glass group relative flex h-full flex-col overflow-hidden rounded-2xl p-5 will-change-transform sm:p-6"
      >
        <div
          className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full opacity-35 transition-opacity group-hover:opacity-75"
          style={{ background: `radial-gradient(circle, ${p.color} 0%, transparent 70%)` }}
        />
        <div className="flex items-center justify-between font-mono text-xs text-bone/50">
          <span>/{p.id} · {p.cat}</span>
          <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" style={{ color: p.color }} />
        </div>
        <h3 className="font-display mt-10 text-2xl font-bold">{p.title}</h3>
        <p className="mt-3 flex-1 text-sm text-bone/70">{p.desc}</p>
        <div className="mt-5 flex flex-wrap gap-2">
          {p.tags.map((t) => (
            <span key={t} className="rounded-full border border-line px-3 py-1 font-mono text-[11px]">{t}</span>
          ))}
        </div>
        <div className="mt-5 flex items-center gap-4 border-t border-line pt-4 font-mono text-xs">
          <a href={p.github} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 transition-colors hover:text-acid">
            <Code2 size={14} /> GitHub
          </a>
          {p.live && (
            <a
              href={p.live}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                'flex items-center gap-1.5 transition-colors hover:text-acid',
                p.liveLabel === 'Play' &&
                  'rounded-full border border-acid/40 bg-acid/15 px-3 py-1 font-semibold text-acid transition-all hover:scale-105 hover:border-acid hover:bg-acid hover:text-acid-fg'
              )}
            >
              {p.liveLabel === 'Play' ? <Play size={12} className="fill-current" /> : <ExternalLink size={14} />}
              {p.liveLabel || 'Live'}
            </a>
          )}
        </div>
      </div>
    </motion.div>
  )
}

export default function App({
  theme,
  onToggleTheme,
  introActive = false,
}: {
  theme: 'dark' | 'light'
  onToggleTheme: () => void
  introActive?: boolean
}) {
  const scroll = useRef(0)
  const role = useTypewriter(profile.typewriter)
  const [filter, setFilter] = useState<'all' | Category>('all')
  const [menuOpen, setMenuOpen] = useState(false)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [resumeLang, setResumeLang] = useState<ResumeLang>('en')
  const activeResume = profile.resumes[resumeLang]
  const resumeRef = useRef(false)
  resumeRef.current = resumeOpen
  const introRef = useRef(introActive)
  introRef.current = introActive
  const navItems = ['about', 'education', 'experience', 'skills', 'work', 'contact']
  const shown = projects.filter((p) => filter === 'all' || p.category === filter)

  useEffect(() => {
    if (!resumeOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setResumeOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.style.overflow = prev
      window.removeEventListener('keydown', onKey)
    }
  }, [resumeOpen])

  useEffect(() => {
    let max = 0
    const updateMax = () => {
      max = document.documentElement.scrollHeight - window.innerHeight
      scroll.current = max > 0 ? window.scrollY / max : 0
    }
    const onScroll = () => {
      if (introRef.current) {
        if (window.scrollY !== 0) window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
        scroll.current = 0
        return
      }
      scroll.current = max > 0 ? window.scrollY / max : 0
    }
    updateMax()

    const ro = new ResizeObserver(updateMax)
    ro.observe(document.documentElement)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', updateMax)

    // Smooth inertial wheel scrolling for discrete mouse wheels (Windows),
    // while leaving native Mac/Windows precision trackpads & reduced-motion untouched.
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let targetY = window.scrollY
    let currentY = window.scrollY
    let rafId = 0
    let active = false

    const tick = () => {
      const diff = targetY - currentY
      if (Math.abs(diff) < 0.5) {
        currentY = targetY
        window.scrollTo({ top: currentY, behavior: 'instant' })
        active = false
        return
      }
      currentY += diff * 0.14
      window.scrollTo({ top: currentY, behavior: 'instant' })
      rafId = window.requestAnimationFrame(tick)
    }

    const onWheel = (e: WheelEvent) => {
      if (introRef.current) {
        e.preventDefault()
        if (active) {
          window.cancelAnimationFrame(rafId)
          active = false
        }
        targetY = 0
        currentY = 0
        return
      }
      if (reducedMotion || e.ctrlKey || resumeRef.current) return
      // Pixel-mode wheels with small fractional/frequent deltas are precision trackpads -> keep native inertia
      const isTrackpad = e.deltaMode === 0 && Math.abs(e.deltaY) < 50 && !Number.isInteger(e.deltaY)
      if (isTrackpad) {
        targetY = window.scrollY
        currentY = window.scrollY
        return
      }
      e.preventDefault()
      if (!active) {
        targetY = window.scrollY
        currentY = window.scrollY
      }
      const step = e.deltaMode === 1 ? e.deltaY * 40 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY
      max = document.documentElement.scrollHeight - window.innerHeight
      targetY = Math.max(0, Math.min(max, targetY + step))
      if (!active) {
        active = true
        rafId = window.requestAnimationFrame(tick)
      }
    }

    window.addEventListener('wheel', onWheel, { passive: false })

    return () => {
      ro.disconnect()
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', updateMax)
      window.removeEventListener('wheel', onWheel)
      window.cancelAnimationFrame(rafId)
    }
  }, [])

  const [formStatus, setFormStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [formFeedback, setFormFeedback] = useState('')
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    if (formStatus === 'submitting') return

    const form = e.currentTarget
    const f = new FormData(form)
    const name = String(f.get('name') ?? '').trim()
    const email = String(f.get('email') ?? '').trim()
    const subject = String(f.get('subject') ?? '').trim()
    const rawMessage = String(f.get('message') ?? '').trim()

    if (name.length < 2) {
      setFormStatus('error')
      setFormFeedback('Please enter your name (at least 2 characters).')
      return
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setFormStatus('error')
      setFormFeedback('Please enter a valid email address.')
      return
    }
    if (rawMessage.length < 5) {
      setFormStatus('error')
      setFormFeedback('Please write a message (at least 5 characters).')
      return
    }

    const message = subject ? `[${subject}]\n\n${rawMessage}` : rawMessage
    setFormStatus('submitting')
    setFormFeedback('')

    try {
      await submitContactMessage({ name, email, message })
      form.reset()
      setFormStatus('success')
      setFormFeedback('Message transmitted successfully! I will get back to you soon.')
    } catch (err) {
      setFormStatus('error')
      setFormFeedback(err instanceof Error ? err.message : 'Failed to send message. Please try again.')
    }
  }
  // Keep 16px (text-base) on mobile to prevent iOS Safari auto-zoom on input focus.
  const input = 'w-full rounded-lg border border-line bg-input-bg px-4 py-3 font-mono text-base text-bone placeholder:text-bone/45 outline-none transition-colors focus:border-acid sm:text-sm'

  return (
    <>
      <Scene scroll={scroll} theme={theme} />

      <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between bg-gradient-to-b from-ink/95 via-ink/75 to-transparent pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-4 pl-[max(1rem,env(safe-area-inset-left))] sm:px-6 md:px-12 md:py-5">
        <a href="#top" className="font-display shrink-0 text-lg font-extrabold tracking-tight">
          JCB<span className="text-acid">.</span>
        </a>
        <nav className="glass-nav hidden gap-6 rounded-full px-6 py-2 font-mono text-xs md:flex lg:gap-8">
          {navItems.map((s) => (
            <a key={s} href={`#${s}`} className="uppercase tracking-widest transition-colors hover:text-acid">{s}</a>
          ))}
        </nav>
        <div className="flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
            className="glass-nav flex h-[38px] w-[38px] cursor-pointer items-center justify-center rounded-full text-bone transition-colors hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acid"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <a
            href="https://joestarjordy.github.io/Wordbound/"
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-[38px] items-center gap-1.5 rounded-full border border-acid/40 bg-acid/15 px-3 py-1.5 font-mono text-xs font-semibold text-acid transition-all hover:scale-105 hover:border-acid hover:bg-acid hover:text-acid-fg"
          >
            <Play size={11} className="fill-current" />
            <span>Play<span className="hidden sm:inline"> Wordbound</span></span>
          </a>
          <button
            type="button"
            onClick={() => setResumeOpen(true)}
            className="min-h-[38px] cursor-pointer rounded-full bg-acid px-3.5 py-1.5 font-mono text-xs font-medium text-acid-fg transition-transform hover:scale-105 sm:px-4 sm:py-2"
          >
            Resume
          </button>
          <button
            type="button"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((o) => !o)}
            className="glass-nav flex h-10 w-10 items-center justify-center rounded-full md:hidden"
          >
            {menuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
        <AnimatePresence>
          {menuOpen && (
            <motion.nav
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.2 }}
              className="glass-nav absolute top-full right-4 left-4 max-h-[calc(100dvh-5.5rem)] overflow-y-auto rounded-2xl p-2.5 font-mono text-sm sm:right-6 sm:left-6 md:hidden"
            >
              <div className="flex flex-col">
                {navItems.map((s) => (
                  <a key={s} href={`#${s}`} onClick={() => setMenuOpen(false)} className="rounded-xl px-4 py-3 tracking-widest uppercase active:bg-surface hover:bg-surface hover:text-acid">
                    {s}
                  </a>
                ))}
              </div>
            </motion.nav>
          )}
        </AnimatePresence>
      </header>

      <main className="relative z-10">
        {/* HERO */}
        <section id="top" className="flex min-h-[100svh] flex-col justify-center px-4 pt-24 pb-12 sm:px-6 md:px-12 md:pt-28">
          <motion.div variants={stagger} initial="hidden" animate="show" className="max-w-3xl">
            <motion.p variants={fadeUp} className="font-mono text-xs text-acid sm:text-sm">
              &gt; STATUS: ONLINE — open for projects
            </motion.p>
            <motion.h1 variants={fadeUp} className="font-display mt-4 text-[clamp(2.35rem,min(11.5vw,14svh),8.5rem)] leading-[0.9] font-extrabold tracking-tighter uppercase">
              Jordy<br /><span className="outline-text">Cahya</span><br />Buana
            </motion.h1>
            <motion.p variants={fadeUp} className="mt-5 min-h-8 font-mono text-base text-ice sm:mt-6 sm:text-xl">
              {role}<span className="animate-pulse">▍</span>
            </motion.p>
            <motion.p variants={fadeUp} className="mt-3 max-w-md text-base text-bone/70 sm:mt-4 sm:text-lg">{profile.tagline}</motion.p>
            <motion.div variants={fadeUp} className="mt-7 flex flex-wrap gap-3 sm:mt-8 sm:gap-4">
              <a href="#work" className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-bone px-5 py-3 font-mono text-xs text-ink transition-colors hover:bg-acid hover:text-acid-fg sm:px-6 sm:text-sm">Explore Projects ↓</a>
              <a href="#contact" className="glass inline-flex min-h-[44px] items-center justify-center rounded-full px-5 py-3 font-mono text-xs transition-colors hover:border-acid sm:px-6 sm:text-sm">Let's Talk</a>
            </motion.div>
          </motion.div>
        </section>

        {/* MARQUEE */}
        <div className="overflow-hidden border-y border-line bg-ink/85 py-3.5 sm:py-4">
          <div className="marquee flex w-max gap-8 font-display text-lg font-bold whitespace-nowrap uppercase sm:gap-10 sm:text-2xl">
            {[...skills, ...skills, ...skills].map((s, i) => (
              <span key={i} className={i % 2 ? 'outline-text' : ''}>{s} <span className="text-acid">✦</span></span>
            ))}
          </div>
        </div>

        {/* ABOUT */}
        <section id="about" className="flex min-h-[100svh] items-center px-4 py-16 sm:px-6 sm:py-24 md:px-12">
          <Reveal className="glass grid w-full max-w-4xl gap-6 rounded-3xl p-5 sm:gap-8 sm:p-8 md:ml-auto md:grid-cols-[200px_1fr] md:p-12">
            <motion.div variants={fadeUp} className="mx-auto w-36 sm:w-44 md:w-full">
              <img src={profile.photo} alt={profile.name} loading="lazy" className="aspect-[3/4] w-full rounded-2xl border border-line object-cover" />
              <p className="mt-3 flex items-center justify-center gap-1.5 font-mono text-xs text-bone/60 md:justify-start"><MapPin size={13} /> {profile.location}</p>
            </motion.div>
            <div className="min-w-0">
              <motion.p variants={fadeUp} className="font-mono text-xs text-acid sm:text-sm">/ about — {profile.role}</motion.p>
              <motion.h2 variants={fadeUp} className="font-display mt-3 text-2xl font-bold sm:text-3xl md:text-4xl">{profile.aboutTitle}</motion.h2>
              {profile.about.map((t) => (
                <motion.p key={t} variants={fadeUp} className="mt-4 text-sm leading-relaxed text-bone/75 sm:text-base">{t}</motion.p>
              ))}
              <motion.div variants={fadeUp} className="mt-6 grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-3">
                {stats.map((s) => (
                  <div key={s.label} className="min-w-0">
                    <div className="font-display text-2xl font-extrabold text-acid sm:text-3xl">{s.value}</div>
                    <div className="font-mono text-[11px] leading-snug text-bone/60">{s.label}</div>
                  </div>
                ))}
              </motion.div>
              <motion.div variants={fadeUp} className="mt-6 flex flex-wrap gap-2.5 font-mono text-xs sm:gap-3">
                <button
                  type="button"
                  onClick={() => setResumeOpen(true)}
                  className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full bg-acid px-4 py-2 text-acid-fg transition-transform hover:scale-105"
                >
                  <Download size={14} /> My Resume
                </button>
                {profile.socials.map((s) => (
                  <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-[38px] items-center rounded-full border border-line-strong px-4 py-2 hover:border-acid hover:text-acid">{s.label} ↗</a>
                ))}
              </motion.div>
            </div>
          </Reveal>
        </section>

        {/* EDUCATION */}
        <section id="education" className="px-4 py-16 sm:px-6 sm:py-24 md:px-12">
          <Reveal>
            <motion.p variants={fadeUp} className="font-mono text-xs text-ice sm:text-sm">/ education</motion.p>
            <motion.h2 variants={fadeUp} className="font-display mt-3 text-3xl font-bold sm:text-4xl md:text-6xl">Where it all started.</motion.h2>

            <motion.div variants={fadeUp} className="glass relative mt-6 overflow-hidden rounded-3xl p-5 sm:mt-8 sm:p-8 md:p-10">
              <GraduationCap aria-hidden className="pointer-events-none absolute -top-6 -right-6 h-32 w-32 text-acid/10 sm:-top-8 sm:-right-8 sm:h-48 sm:w-48" />
              <div className="font-mono text-xs text-acid">{education.date}</div>
              <h3 className="font-display mt-2 text-2xl font-bold sm:text-3xl md:text-4xl">{education.school}</h3>
              <div className="mt-1 font-mono text-xs text-ice sm:text-sm">{education.faculty}</div>
              <div className="mt-1 text-sm text-bone/80 sm:text-base">{education.degree}</div>
              <p className="mt-4 max-w-2xl text-sm leading-relaxed text-bone/70">{education.summary}</p>
              <div className="mt-5 flex flex-wrap gap-2 font-mono text-[11px] sm:mt-6 sm:text-xs">
                {education.highlights.map((h) => (
                  <span key={h} className="rounded-full border border-line-strong px-3 py-1.5 hover:border-acid hover:text-acid sm:px-4 sm:py-2">{h}</span>
                ))}
              </div>
              <div className="mt-7 grid grid-cols-2 gap-5 border-t border-line pt-6 sm:mt-8 sm:gap-6 md:grid-cols-4">
                {[
                  { to: 6, suffix: '', label: 'Years at FILKOM' },
                  { to: projects.length, suffix: '+', label: 'Projects built' },
                  { to: 1, suffix: '', label: 'Published paper' },
                  { to: education.focus.length, suffix: '', label: 'Focus areas' },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="font-display text-3xl font-extrabold text-acid sm:text-4xl"><CountUp to={s.to} suffix={s.suffix} /></div>
                    <div className="font-mono text-[11px] text-bone/60">{s.label}</div>
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center gap-1.5 font-mono text-xs text-bone/60"><MapPin size={13} /> {education.location}</div>
            </motion.div>
          </Reveal>

          <Reveal className="mt-12 sm:mt-16">
            <motion.p variants={fadeUp} className="font-mono text-xs text-acid sm:text-sm">/ the journey</motion.p>
            <div className="relative mt-6 grid gap-6 md:grid-cols-4">
              <div aria-hidden className="absolute top-4 right-0 left-0 hidden h-px bg-gradient-to-r from-acid via-ice to-transparent md:block" />
              {education.milestones.map((m) => (
                <motion.div key={m.year} variants={fadeUp} className="relative md:pt-10">
                  <span className="absolute top-2.5 hidden h-3 w-3 rounded-full bg-acid shadow-[0_0_14px_var(--color-acid)] md:block" />
                  <div className="font-display text-2xl font-extrabold sm:text-3xl"><span className="outline-text">{m.year}</span></div>
                  <h4 className="font-display mt-1 text-lg font-bold">{m.title}</h4>
                  <p className="mt-1 text-sm text-bone/70">{m.desc}</p>
                </motion.div>
              ))}
            </div>
          </Reveal>

          <Reveal className="mt-12 sm:mt-16">
            <motion.p variants={fadeUp} className="font-mono text-xs text-ice sm:text-sm">/ what I focused on</motion.p>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 sm:gap-6 xl:grid-cols-4">
              {education.focus.map((f) => {
                const Icon = focusIcons[f.icon as keyof typeof focusIcons]
                return (
                  <motion.div
                    key={f.title}
                    variants={fadeUp}
                    whileHover={{ y: -8, rotateX: 4, rotateY: -4 }}
                    style={{ transformPerspective: 800 }}
                    className="glass group rounded-2xl p-5 transition-colors hover:border-acid sm:p-6"
                  >
                    <Icon size={28} className="text-acid transition-transform group-hover:scale-110" />
                    <h4 className="font-display mt-4 text-lg font-bold">{f.title}</h4>
                    <p className="mt-2 text-sm text-bone/70">{f.desc}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5 font-mono text-[11px] text-ice">
                      {f.tags.map((t) => <span key={t} className="rounded-full bg-surface px-2.5 py-1">{t}</span>)}
                    </div>
                  </motion.div>
                )
              })}
            </div>
          </Reveal>
        </section>

        {/* EXPERIENCE + THESIS */}
        <section id="experience" className="px-4 py-16 sm:px-6 sm:py-24 md:px-12">
          <Reveal className="grid gap-6 lg:grid-cols-2">
            <div>
              <motion.p variants={fadeUp} className="font-mono text-xs text-ice sm:text-sm">/ experience</motion.p>
              <motion.h2 variants={fadeUp} className="font-display mt-3 text-3xl font-bold sm:text-4xl md:text-5xl">Where I've levelled up.</motion.h2>
              <div className="mt-7 space-y-5 border-l border-line pl-5 sm:mt-8 sm:pl-6">
                {experience.map((e) => (
                  <motion.div key={e.role} variants={fadeUp} className="glass relative rounded-2xl p-5 sm:p-6">
                    <span className="absolute top-7 -left-[27px] h-3 w-3 rounded-full bg-acid shadow-[0_0_14px_var(--color-acid)] sm:top-8 sm:-left-[31px]" />
                    <div className="font-mono text-xs text-acid">{e.date}</div>
                    <h3 className="font-display mt-1 text-lg font-bold sm:text-xl">{e.role}</h3>
                    <div className="text-sm text-ice">{e.org}</div>
                    <p className="mt-2 text-sm leading-relaxed text-bone/70">{e.desc}</p>
                  </motion.div>
                ))}
              </div>
            </div>
            <motion.a
              variants={fadeUp}
              href={thesis.href}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex min-h-[22rem] flex-col justify-end overflow-hidden rounded-3xl border border-line p-6 text-[#ecece4] sm:min-h-[26rem] sm:p-8"
              style={{ backgroundImage: `linear-gradient(to top, rgba(7,8,10,.97) 35%, rgba(7,8,10,.55)), url(${thesis.cover})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
            >
              <span className="mb-3 flex items-center gap-2 font-mono text-xs text-[#c6ff3d]"><BookOpen size={14} /> Published Thesis</span>
              <h3 className="font-display text-lg leading-snug font-bold text-[#ecece4] sm:text-xl">“{thesis.title}”</h3>
              <p className="mt-3 font-mono text-xs text-[#5ee7ff]">{thesis.journal}</p>
              <p className="mt-2 text-sm text-[#ecece4]/75">{thesis.summary}</p>
              <span className="mt-5 inline-flex items-center gap-2 font-mono text-sm text-[#ecece4] group-hover:text-[#c6ff3d]">Read Published Paper <ArrowUpRight size={16} /></span>
            </motion.a>
          </Reveal>
        </section>

        {/* SKILLS */}
        <section id="skills" className="flex min-h-[70svh] items-center px-4 py-16 sm:px-6 sm:py-24 md:px-12">
          <Reveal className="max-w-3xl">
            <motion.p variants={fadeUp} className="font-mono text-xs text-ice sm:text-sm">/ tech stack</motion.p>
            <motion.h2 variants={fadeUp} className="font-display mt-3 text-3xl font-bold sm:text-4xl md:text-6xl">Stack I bend to my will.</motion.h2>
            <div className="mt-8 flex flex-wrap gap-2.5 sm:mt-10 sm:gap-3">
              {skills.map((s) => (
                <motion.span
                  key={s}
                  variants={fadeUp}
                  whileHover={{ scale: 1.1, rotate: -2 }}
                  className="glass cursor-default rounded-full px-3.5 py-2 font-mono text-xs hover:border-ice hover:text-ice sm:px-5 sm:py-3 sm:text-sm"
                >
                  {s}
                </motion.span>
              ))}
            </div>
          </Reveal>
        </section>

        {/* WORK */}
        <section id="work" className="px-4 py-16 sm:px-6 sm:py-24 md:px-12">
          <Reveal>
            <motion.p variants={fadeUp} className="font-mono text-xs text-[#e11d48] sm:text-sm">/ engineered systems &amp; creative labs</motion.p>
            <motion.h2 variants={fadeUp} className="font-display mt-3 text-3xl font-bold sm:text-4xl md:text-6xl">Selected projects.</motion.h2>
            <motion.div variants={fadeUp} className="mt-6 flex flex-wrap gap-2 font-mono text-xs sm:mt-8">
              {categories.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setFilter(c.id)}
                  className={cn(
                    'min-h-[38px] cursor-pointer rounded-full border px-3.5 py-2 transition-colors sm:px-4',
                    filter === c.id ? 'border-acid bg-acid text-acid-fg' : 'border-line-strong hover:border-acid hover:text-acid',
                  )}
                >
                  {c.label}
                </button>
              ))}
            </motion.div>
          </Reveal>
          <motion.div layout className="mt-7 grid gap-5 sm:mt-8 sm:gap-6 md:grid-cols-2 xl:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {shown.map((p) => <ProjectCard key={p.id} p={p} />)}
            </AnimatePresence>
          </motion.div>
        </section>

        {/* CONTACT */}
        <section id="contact" className="flex min-h-[100svh] flex-col justify-center px-4 pt-16 pb-[max(2.5rem,env(safe-area-inset-bottom))] sm:px-6 sm:pt-24 md:px-12">
          <Reveal className="grid items-center gap-10 sm:gap-12 lg:grid-cols-2">
            <div className="@container min-w-0">
              <motion.p variants={fadeUp} className="font-mono text-xs text-acid sm:text-sm">/ contact</motion.p>
              <motion.h2 variants={fadeUp} className="font-display mt-3 text-[clamp(1.5rem,8.5cqw,4.5rem)] leading-[1.05] font-extrabold whitespace-nowrap uppercase">
                Let's create<br /><span className="outline-text">something</span><br />together.
              </motion.h2>
              <motion.p variants={fadeUp} className="mt-5 max-w-md text-sm text-bone/70 sm:mt-6 sm:text-base">
                I'm always open to discussing new engineering projects, mobile systems, or collaboration ideas.
              </motion.p>
              <motion.a variants={fadeUp} href={`mailto:${profile.email}`} className="mt-5 inline-flex items-center gap-3 font-mono text-xs break-all hover:text-acid sm:mt-6 sm:text-sm">
                <Mail size={18} className="shrink-0" /> {profile.email}
              </motion.a>
              <motion.div variants={fadeUp} className="mt-3 flex items-center gap-3 font-mono text-xs text-bone/70 sm:text-sm">
                <MapPin size={18} className="shrink-0" /> {profile.location}
              </motion.div>
            </div>
            <motion.form variants={fadeUp} onSubmit={onSubmit} className="glass relative z-10 min-w-0 space-y-4 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2 pb-2 font-mono text-xs text-bone/50">
                <span className="h-3 w-3 shrink-0 rounded-full bg-red-500" /><span className="h-3 w-3 shrink-0 rounded-full bg-yellow-400" /><span className="h-3 w-3 shrink-0 rounded-full bg-green-500" />
                <span className="ml-2 truncate">jordy@malang:~$ mailer.sh</span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <input name="name" required disabled={formStatus === 'submitting'} placeholder="Your Name" aria-label="Name" className={input} />
                <input name="email" type="email" required disabled={formStatus === 'submitting'} placeholder="you@example.com" aria-label="Email" className={input} />
              </div>
              <input name="subject" disabled={formStatus === 'submitting'} placeholder="Subject (optional)" aria-label="Subject" className={input} />
              <textarea name="message" required disabled={formStatus === 'submitting'} rows={5} placeholder="Write your message here..." aria-label="Message" className={input} />
              <button
                type="submit"
                disabled={formStatus === 'submitting'}
                className="inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-acid px-6 py-3 font-mono text-sm font-medium text-acid-fg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acid disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:scale-100 sm:w-auto"
              >
                {formStatus === 'submitting' ? (
                  <>
                    <Loader2 size={16} className="animate-spin" /> Transmitting...
                  </>
                ) : (
                  'Execute Transmission'
                )}
              </button>
              {formStatus === 'success' && (
                <p role="status" aria-live="polite" className="flex items-center gap-2 font-mono text-xs text-ice">
                  <CheckCircle2 size={15} className="shrink-0 text-acid" /> {formFeedback}
                </p>
              )}
              {formStatus === 'error' && (
                <p role="alert" className="flex items-center gap-2 font-mono text-xs text-[#e11d48]">
                  <AlertCircle size={15} className="shrink-0" /> {formFeedback}
                </p>
              )}
            </motion.form>
          </Reveal>
          <footer className="mt-16 font-mono text-xs text-bone/50 sm:mt-24">© {new Date().getFullYear()} {profile.name}. All Rights Reserved.</footer>
        </section>
      </main>

      {/* RESUME POPUP MODAL */}
      <AnimatePresence>
        {resumeOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Resume preview"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={() => setResumeOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 pt-[max(0.75rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] sm:p-6 md:p-8"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 16 }}
              transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="glass flex h-[90dvh] max-h-[90dvh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-line bg-panel shadow-2xl sm:rounded-3xl"
            >
              <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-line px-4 py-3 sm:gap-3 sm:py-3.5 md:px-6 md:py-4">
                <div className="flex min-w-0 items-center gap-2 font-mono text-xs md:text-sm">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-acid" />
                  <span className="truncate text-bone">{activeResume.fileName}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <a
                    href={activeResume.url}
                    download={activeResume.fileName}
                    className="flex min-h-[34px] items-center gap-1.5 rounded-full bg-acid px-3 py-1.5 font-medium text-acid-fg transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acid sm:px-3.5"
                  >
                    <Download size={14} /> Download
                  </a>
                  <button
                    type="button"
                    aria-label={`Switch resume language (currently ${activeResume.label})`}
                    title="Switch between English and Bahasa"
                    onClick={() => setResumeLang((l) => (l === 'en' ? 'id' : 'en'))}
                    className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-ice/40 bg-ice/10 px-3 py-1.5 font-medium text-ice transition-colors hover:border-ice hover:bg-ice hover:text-acid-fg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ice sm:px-3.5"
                  >
                    <Languages size={14} /> {activeResume.label}
                  </button>
                  <button
                    type="button"
                    aria-label="Close resume popup"
                    onClick={() => setResumeOpen(false)}
                    className="flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-line-strong px-3 py-1.5 text-bone transition-colors hover:border-acid hover:text-acid focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-acid sm:px-3.5"
                  >
                    <X size={14} /> Close
                  </button>
                </div>
              </div>
              <div className="relative flex-1 overflow-auto bg-ink [-webkit-overflow-scrolling:touch]">
                <iframe
                  key={resumeLang}
                  src={`${activeResume.url}#view=FitH`}
                  title={`${profile.name} Resume (${activeResume.label})`}
                  className="h-full w-full border-0"
                />
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-line bg-ink/85 px-4 py-2.5 font-mono text-[11px] text-bone/70 md:hidden">
                <span>Preview clipped on mobile?</span>
                <a
                  href={activeResume.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line-strong px-3 py-1.5 text-bone hover:border-acid hover:text-acid"
                >
                  <ExternalLink size={12} /> Open PDF
                </a>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}

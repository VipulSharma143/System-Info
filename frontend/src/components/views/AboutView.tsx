import { memo, type CSSProperties, type ReactNode, type SVGProps } from 'react';
import {
  ArrowUpRight,
  BatteryCharging,
  Cpu,
  Globe,
  HardDrive,
  MapPin,
  MemoryStick,
  Network,
  Quote,
  Thermometer,
  type LucideIcon,
} from 'lucide-react';

import { ABOUT_LINKS, openExternal } from '../../lib/externalLinks';
import { APP_VERSION } from '../../lib/version';
import { ViewContainer } from '../common/Primitives';

// Brand marks are not in the installed icon set, so these two are drawn here (simple, single-colour paths).
function GitHubIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12" />
    </svg>
  );
}

function LinkedInIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
    </svg>
  );
}

const LINKS: { label: string; url: string; icon: ReactNode }[] = [
  { label: 'Portfolio', url: ABOUT_LINKS.portfolio, icon: <Globe className="h-4 w-4" /> },
  { label: 'GitHub', url: ABOUT_LINKS.github, icon: <GitHubIcon className="h-4 w-4" /> },
  { label: 'LinkedIn', url: ABOUT_LINKS.linkedin, icon: <LinkedInIcon className="h-4 w-4" /> },
];

const SHOWS: { icon: LucideIcon; text: string }[] = [
  { icon: Cpu, text: 'CPU and GPU usage and temperatures' },
  { icon: MemoryStick, text: 'RAM usage and detailed memory information' },
  { icon: HardDrive, text: 'Storage information and drive temperatures' },
  { icon: BatteryCharging, text: 'Battery information and history' },
  { icon: Network, text: 'Network activity and speed' },
  { icon: Thermometer, text: 'Other available hardware sensors and system details' },
];

// The idea in the developer's own three phrases.
const PROMISES = [
  { big: 'Nothing hidden.', small: 'Show as much actual hardware information as possible, without hiding details.' },
  { big: 'Nothing faked.', small: 'No fake values.' },
  { big: 'Nothing sugarcoated.', small: 'Show what is actually happening inside the computer, as it is.' },
] as const;

// The accent, drawn toward the text colour: stays readable on both the dark and the light theme.
const GRADIENT = 'linear-gradient(100deg, var(--accent) 10%, color-mix(in srgb, var(--accent) 55%, var(--text)) 90%)';

/** Fades a block in once, in order. Disabled for people who ask their system for less motion (see components.css). */
const rise = (step: number) => ({ style: { '--rise-delay': `${step * 90}ms` } as CSSProperties });

/** A pill button: opens in the system's default browser, from the desktop window and from a plain browser tab alike. */
function LinkPill({ label, url, icon }: (typeof LINKS)[number]) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        e.preventDefault();
        void openExternal(url);
      }}
      className="group inline-flex h-10 items-center gap-2 rounded-full border border-line-strong px-4 text-[13px] font-medium text-ink transition-all duration-150 hover:-translate-y-px hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]"
    >
      <span className="text-muted transition-colors group-hover:text-[var(--accent)]">{icon}</span>
      {label}
      <ArrowUpRight className="-mr-1 h-3.5 w-3.5 text-faint transition-transform group-hover:translate-x-px group-hover:-translate-y-px group-hover:text-[var(--accent)]" />
    </a>
  );
}

/** Left column label of a section: a number and a short name, in small caps. */
function Label({ n, children }: { n: string; children: ReactNode }) {
  return (
    <p className="eyebrow flex items-center gap-3 lg:pt-2">
      <span className="num text-[var(--accent)]">{n}</span>
      <span aria-hidden="true" className="h-px w-6 bg-line-strong" />
      {children}
    </p>
  );
}

const SECTION = 'rise grid gap-x-12 gap-y-5 lg:grid-cols-[170px_minmax(0,1fr)]';
const TEXT = 'text-[16px] leading-[1.8] text-muted';

/**
 * Who made System Info and why. A typographic page on the plain app background: one big headline, then the story
 * in numbered sections, and a closing statement. No boxes, no background effects. Only the developer's own words
 * and the app's own version appear: nothing invented. No polling, no data, no requests.
 */
function AboutView() {
  return (
    <ViewContainer>
      <div className="mx-auto w-full max-w-[62rem] pb-16">
        {/* Headline and the person behind it */}
        <header className="pt-6 sm:pt-10">
          <p {...rise(0)} className="rise eyebrow flex items-center gap-2">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
            About
          </p>
          <h1 {...rise(1)} className="rise mt-4 text-[clamp(2.5rem,6.5vw,4.5rem)] font-semibold leading-[1.02] tracking-[-0.04em] text-ink">
            Why I built{' '}
            <span className="bg-clip-text text-transparent" style={{ backgroundImage: GRADIENT }}>
              System&nbsp;Info
            </span>
          </h1>

          <div {...rise(2)} className="rise mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <div className="flex items-center gap-3.5">
              <span aria-hidden="true" className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[15px] font-semibold tracking-tight text-white" style={{ backgroundImage: GRADIENT }}>
                VS
              </span>
              <div className="leading-tight">
                <p className="text-[16px] font-semibold tracking-tight text-ink">Vipul Sharma</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2.5 text-[13px] text-muted">
                  Software Engineer
                  <span className="inline-flex items-center gap-1 text-faint">
                    <MapPin className="h-3 w-3" />
                    India (UTC+5:30)
                  </span>
                </p>
              </div>
            </div>
            <nav aria-label="Links" className="flex flex-wrap gap-2.5">
              {LINKS.map((l) => <LinkPill key={l.label} {...l} />)}
            </nav>
          </div>
        </header>

        {/* 01 The story */}
        <section {...rise(3)} className={`${SECTION} mt-20`}>
          <Label n="01">The story</Label>
          <div className="max-w-[40rem] space-y-5">
            <p className="text-[clamp(1.2rem,2.2vw,1.5rem)] font-medium leading-[1.45] tracking-tight text-ink">
              I was bored with the usual system-monitoring tools. Most of them showed limited information, incomplete hardware readings or values that weren’t always accurate, especially when comparing Windows and Linux.
            </p>
            <p className={TEXT}>I wanted something different, so I decided to build my own system-monitoring application.</p>
          </div>
        </section>

        {/* 02 The idea */}
        <section {...rise(4)} className={`${SECTION} mt-16`}>
          <Label n="02">The idea</Label>
          <div className="max-w-[40rem]">
            <p className={TEXT}>
              The idea was simple: <span className="font-medium text-ink">show as much actual hardware information as possible</span>, without hiding details, using fake values or sugarcoating anything.
            </p>
            <ul className="mt-6">
              {PROMISES.map((p) => (
                <li key={p.big} className="group border-t border-line py-5 transition-colors last:border-b hover:border-[var(--accent)]">
                  <p className="text-[clamp(1.5rem,3.4vw,2.25rem)] font-semibold leading-tight tracking-[-0.03em] text-ink transition-colors group-hover:text-[var(--accent)]">{p.big}</p>
                  <p className="mt-1.5 text-[13px] text-faint">{p.small}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 03 What it shows */}
        <section {...rise(5)} className={`${SECTION} mt-16`}>
          <Label n="03">What it shows</Label>
          <div className="max-w-[40rem]">
            <p className={TEXT}>I wanted one application that could show what’s actually happening inside a computer, including:</p>
            <ul className="mt-5">
              {SHOWS.map(({ icon: Icon, text }, i) => (
                <li key={text} className="group flex items-center gap-4 border-t border-line py-3.5 transition-colors last:border-b hover:border-[var(--accent)]">
                  <span className="num w-6 text-[12px] text-faint transition-colors group-hover:text-[var(--accent)]">{String(i + 1).padStart(2, '0')}</span>
                  <span className="flex-1 text-[16px] text-ink transition-transform duration-150 group-hover:translate-x-1">{text}</span>
                  <Icon className="h-[18px] w-[18px] shrink-0 text-faint transition-colors group-hover:text-[var(--accent)]" strokeWidth={1.8} />
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* 04 Windows and Linux */}
        <section {...rise(6)} className={`${SECTION} mt-16`}>
          <Label n="04">Windows and Linux</Label>
          <div className="max-w-[40rem]">
            <p className="text-[clamp(1.5rem,3.4vw,2.25rem)] font-semibold leading-tight tracking-[-0.03em] text-ink">
              Windows <span className="text-faint">+</span> Linux
            </p>
            <p className={`${TEXT} mt-3`}>
              Values that weren’t always accurate, especially when comparing Windows and Linux, is what started this. Supporting both is part of the goal.
            </p>
          </div>
        </section>

        {/* 05 The goal */}
        <section {...rise(7)} className={`${SECTION} mt-16`}>
          <Label n="05">The goal</Label>
          <p className={`max-w-[40rem] ${TEXT}`}>
            The goal is to keep improving it, support both Windows and Linux, and make it useful for anyone who wants to understand what’s happening on their system.
          </p>
        </section>

        {/* The point of it all */}
        <p {...rise(8)} className="rise mt-20 text-[clamp(1.75rem,4.2vw,3rem)] font-semibold leading-[1.1] tracking-[-0.03em] text-ink">
          <span className="block text-[0.45em] font-medium uppercase tracking-[0.12em] text-faint">In short</span>
          <span className="bg-clip-text text-transparent" style={{ backgroundImage: GRADIENT }}>Real hardware data.</span>
          <br />
          No fake values.
          <br />
          No unnecessary limitations.
        </p>

        {/* Closing line */}
        <footer {...rise(9)} className="rise mt-20">
          <div className="flex items-center gap-4">
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-r from-transparent to-[var(--line-strong)]" />
            <figure className="flex max-w-md items-center gap-2.5 text-center">
              <Quote aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" />
              <blockquote className="text-[13px] italic leading-relaxed text-muted">An idiot admires complexity, a genius admires simplicity.</blockquote>
            </figure>
            <span aria-hidden="true" className="h-px flex-1 bg-gradient-to-l from-transparent to-[var(--line-strong)]" />
          </div>
          <p className="num mt-6 text-center text-[11px] text-faint">System Info v{APP_VERSION}</p>
        </footer>
      </div>
    </ViewContainer>
  );
}

export default memo(AboutView);
import type { ReactNode } from 'react';
import { FLATS, type ScoreLine } from '@/lib/flats';
import { cld } from '@/lib/upload';

/** Round profile photo, or a coloured initial when there's no photo. */
export function Avatar({
  name,
  color,
  size = 48,
  verified = false,
  photoUrl,
}: {
  name: string;
  color: string;
  size?: number;
  verified?: boolean;
  photoUrl?: string | null;
}) {
  return (
    <span className="relative inline-grid shrink-0" style={{ width: size, height: size }}>
      {photoUrl ? (
        <img
          src={cld(photoUrl, size * 2, size * 2)} // 2x for sharp images on high-DPI screens
          alt=""
          className="size-full rounded-full border-2 border-ink object-cover"
          loading="lazy"
        />
      ) : (
        <span
          className="grid place-items-center rounded-full border-2 border-ink font-display"
          style={{ background: color, fontSize: size * 0.42 }}
          aria-hidden="true"
        >
          {name[0]}
        </span>
      )}
      {verified && <VerifiedTick className="absolute -right-1 -bottom-1" />}
    </span>
  );
}

export function VerifiedTick({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 20 20" className={`size-5 ${className}`} role="img" aria-label="Verified">
      <path
        d="M10 1l2.4 1.8 3-.2.9 2.9 2.4 1.8-1 2.7 1 2.7-2.4 1.8-.9 2.9-3-.2L10 19l-2.4-1.8-3 .2-.9-2.9L1.3 12.7l1-2.7-1-2.7 2.4-1.8.9-2.9 3 .2Z"
        fill="var(--color-cobalt)"
        stroke="var(--color-ink)"
        strokeWidth="1.2"
      />
      <path
        d="m6.5 10.2 2.3 2.3 4.7-4.9"
        fill="none"
        stroke="var(--color-paper)"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function Chip({
  children,
  tone = 'plain',
}: {
  children: ReactNode;
  tone?: 'plain' | 'solid';
}) {
  return (
    <span
      className={`inline-flex items-center rounded-pill border-2 border-ink px-3 py-0.5 text-[13px] font-semibold ${
        tone === 'solid' ? 'bg-ink text-paper' : 'bg-white'
      }`}
    >
      {children}
    </span>
  );
}

/** FLATS score bars: the "why you matched" breakdown. */
export function ScoreBreakdown({
  lines,
  compact = false,
}: {
  lines: ScoreLine[];
  compact?: boolean;
}) {
  return (
    <ul className={compact ? 'space-y-2' : 'space-y-3'}>
      {lines.map((l) => {
        const d = FLATS[l.dimension];
        const pct = Math.round((l.score / l.max) * 100);
        return (
          <li key={l.dimension} className="grid grid-cols-[28px_1fr] items-start gap-3">
            <span
              aria-hidden="true"
              className="grid size-7 place-items-center rounded-md border-2 border-ink text-sm font-black"
              style={{ background: d.color, color: d.ink, fontStretch: '125%' }}
            >
              {d.letter}
            </span>
            <div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={l.fits ? '' : 'font-semibold'}>
                  {!l.fits && <span className="mr-1 text-tomato">Talk about it:</span>}
                  {l.reason}
                </span>
                <span className="shrink-0 text-ink-soft tabular-nums">
                  <span className="sr-only">{d.name} </span>
                  {l.score}/{l.max}
                </span>
              </div>
              {!compact && (
                <div className="mt-1.5 h-2 overflow-hidden rounded-pill border border-ink/30 bg-paper-deep">
                  <div
                    className="h-full rounded-pill"
                    style={{ width: `${pct}%`, background: d.color }}
                  />
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}

/** Simple illustrated room, standing in for listing photos until uploads exist (Stage 3). */
export function RoomArt({ color, className = '' }: { color: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 320 200"
      className={className}
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      <rect width="320" height="200" fill={color} />
      <rect y="150" width="320" height="50" fill="var(--color-paper-deep)" />
      <rect
        x="196"
        y="34"
        width="84"
        height="78"
        rx="4"
        fill="var(--color-paper)"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
      <path d="M238 34v78M196 73h84" stroke="var(--color-ink)" strokeWidth="3" />
      <circle cx="262" cy="52" r="9" fill="var(--color-butter)" />
      <rect
        x="30"
        y="116"
        width="130"
        height="34"
        rx="6"
        fill="var(--color-paper)"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
      <rect
        x="30"
        y="98"
        width="38"
        height="22"
        rx="6"
        fill="var(--color-white)"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
      <path d="M30 150v14M160 150v14" stroke="var(--color-ink)" strokeWidth="3" />
      <path
        d="M118 60c0-16 26-16 26 0v56h-26Z"
        fill="var(--color-mint)"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
      <path d="M131 88v28" stroke="var(--color-ink)" strokeWidth="3" />
    </svg>
  );
}

export function PageTitle({
  title,
  sub,
  action,
}: {
  title: string;
  sub?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[clamp(32px,4vw,46px)] leading-[1.05]">{title}</h1>
        {sub && <p className="mt-2 max-w-[60ch] text-ink-soft">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

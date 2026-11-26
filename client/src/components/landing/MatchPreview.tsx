import { useEffect, useState } from 'react';

/**
 * A static preview of the product's core idea: a compatibility score
 * that explains itself. In Stage 4 this same card is fed by the real
 * matching engine's `scoreBreakdown`.
 */
const reasons = [
  { fits: true, text: 'Both of you are asleep by 11:30 pm on weeknights' },
  { fits: true, text: 'Dishes done the same night, for both of you' },
  { fits: true, text: 'Vegetarian kitchen, eggs are fine' },
  { fits: true, text: 'Budgets overlap at ₹9,000–11,000 each' },
  { fits: false, text: 'Talk about it: Riya has friends over most Saturdays' },
];

const TARGET = 87;

export function MatchPreview() {
  const score = useCountUp(TARGET, 900);

  return (
    <div className="relative">
      {/* Card behind, slightly turned: suggests there are more matches */}
      <div
        aria-hidden="true"
        className="absolute inset-0 translate-x-3 translate-y-3 rotate-2 rounded-[28px] border-2 border-ink bg-sky"
      />

      <article
        aria-label="Example match between you and Riya"
        className="relative rounded-[28px] border-2 border-ink bg-white p-6 sm:p-7"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="flex -space-x-3">
            <Avatar initials="You" bg="var(--color-butter)" />
            <Avatar initials="R" bg="var(--color-blush)" />
          </div>
          <div className="text-right">
            <p className="font-display text-[56px] leading-none tabular-nums">
              {score}
              <span className="text-[32px]">%</span>
            </p>
            <p className="text-sm text-ink-soft">lifestyle fit</p>
          </div>
        </div>

        <div className="mt-5 border-t-2 border-dashed border-ink/25 pt-5">
          <p className="font-display text-xl">Riya, 24, UX designer</p>
          <p className="text-sm text-ink-soft">Has a 2BHK in Vidyanagar, moving in by 1 January</p>
        </div>

        <ul className="mt-5 space-y-2.5">
          {reasons.map((r, i) => (
            <li
              key={r.text}
              className="flex items-start gap-3 text-[15px] leading-snug opacity-0"
              style={{ animation: `row-in 320ms ease-out ${300 + i * 110}ms forwards` }}
            >
              <span
                aria-hidden="true"
                className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full border-2 border-ink text-[11px] font-bold ${
                  r.fits ? 'bg-mint' : 'bg-butter'
                }`}
              >
                {r.fits ? '✓' : '!'}
              </span>
              <span>
                <span className="sr-only">{r.fits ? 'Match: ' : ''}</span>
                {r.text}
              </span>
            </li>
          ))}
        </ul>
      </article>

      <Sticker />
    </div>
  );
}

function Avatar({ initials, bg }: { initials: string; bg: string }) {
  return (
    <span
      className="grid size-14 place-items-center rounded-full border-2 border-ink font-display text-lg"
      style={{ background: bg }}
    >
      {initials}
    </span>
  );
}

/** Round badge, like the stamped stickers in the moodboard. */
function Sticker() {
  return (
    <svg
      viewBox="0 0 120 120"
      className="absolute -bottom-12 -left-6 w-24 -rotate-12 sm:-left-10 sm:w-28"
      role="img"
      aria-label="No brokerage"
    >
      <circle
        cx="60"
        cy="60"
        r="56"
        fill="var(--color-butter)"
        stroke="var(--color-ink)"
        strokeWidth="3"
      />
      <defs>
        <path id="ring" d="M60 60m-40 0a40 40 0 1 1 80 0a40 40 0 1 1-80 0" />
      </defs>
      <text fontSize="13" fontWeight="700" letterSpacing="2.4" fill="var(--color-ink)">
        <textPath href="#ring">no brokerage ✱ no brokerage ✱</textPath>
      </text>
      <text
        x="60"
        y="68"
        textAnchor="middle"
        fontSize="26"
        fontFamily="Gloock, serif"
        fill="var(--color-tomato)"
      >
        ₹0
      </text>
    </svg>
  );
}

/** Counts from 0 to `target`. Jumps straight to the end if the user prefers reduced motion. */
function useCountUp(target: number, durationMs: number) {
  const [reduceMotion] = useState(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );
  const [value, setValue] = useState(reduceMotion ? target : 0);

  useEffect(() => {
    if (reduceMotion) return;
    let frame = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3);
      setValue(Math.round(eased * target));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, durationMs, reduceMotion]);

  return value;
}

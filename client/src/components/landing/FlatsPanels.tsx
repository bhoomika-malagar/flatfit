import type { ReactNode } from 'react';

/**
 * The five lifestyle dimensions FlatFit matches on.
 * Their initials spell FLATS, which is the signature visual of the brand.
 * The same five keys become fields in the LifestylePrefs model in Stage 2.
 */
const dimensions: {
  letter: string;
  name: string;
  question: string;
  bg: string;
  fg?: string;
  icon: ReactNode;
}[] = [
  {
    letter: 'F',
    name: 'Food',
    question: 'Veg, non-veg, or eggs-only kitchen?',
    bg: 'var(--color-mint)',
    icon: <PlateIcon />,
  },
  {
    letter: 'L',
    name: 'Lights out',
    question: 'Asleep by 11, or up till 3?',
    bg: 'var(--color-cobalt)',
    fg: 'var(--color-paper)',
    icon: <MoonIcon />,
  },
  {
    letter: 'A',
    name: 'Air',
    question: 'Smoking: never, balcony only, or anywhere?',
    bg: 'var(--color-sky)',
    icon: <WindowIcon />,
  },
  {
    letter: 'T',
    name: 'Tidiness',
    question: 'Dishes the same night, or the same week?',
    bg: 'var(--color-butter)',
    icon: <BroomIcon />,
  },
  {
    letter: 'S',
    name: 'Social',
    question: 'Friends over every weekend, or a quiet home?',
    bg: 'var(--color-blush)',
    icon: <DoorIcon />,
  },
];

export function FlatsPanels() {
  return (
    <section className="border-b-2 border-ink" aria-labelledby="flats-heading">
      <div className="mx-auto max-w-7xl px-5 pt-20 pb-10">
        <h2
          id="flats-heading"
          className="max-w-[18ch] font-display text-[clamp(34px,4.6vw,56px)] leading-[1.04]"
        >
          Rent is the easy part. Living together is the rest.
        </h2>
        <p className="mt-5 max-w-[56ch] text-lg leading-relaxed text-ink-soft">
          Listings tell you about the flat. FlatFit asks about the five things that decide whether
          it feels like home.
        </p>
      </div>

      <ul className="grid border-t-2 border-ink sm:grid-cols-2 lg:grid-cols-5">
        {dimensions.map((d, i) => (
          <li
            key={d.letter}
            className={`flex min-h-[260px] flex-col sm:min-h-[340px] justify-between border-ink p-6 ${
              i < dimensions.length - 1 ? 'border-b-2 lg:border-r-2 lg:border-b-0' : ''
            } ${i % 2 === 0 ? 'sm:border-r-2' : ''}`}
            style={{ background: d.bg, color: d.fg ?? 'var(--color-ink)' }}
          >
            <div className="flex items-baseline gap-2">
              <span
                aria-hidden="true"
                className="text-[88px] leading-[0.8] font-black"
                style={{ fontStretch: '125%' }}
              >
                {d.letter}
              </span>
              <h3 className="text-lg font-bold">{d.name}</h3>
            </div>

            <div className="my-6 self-center">{d.icon}</div>

            <p className="font-display text-[22px] leading-snug">{d.question}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ── Simple line icons, drawn for FlatFit (stroke = currentColor) ── */

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 96 96"
      className="size-24"
      fill="none"
      stroke="currentColor"
      strokeWidth="3.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

function PlateIcon() {
  return (
    <Icon>
      <circle cx="48" cy="52" r="28" fill="var(--color-paper)" />
      <circle cx="48" cy="52" r="17" />
      <path d="M14 18v20m-5-20v12a5 5 0 0 0 10 0V18M82 18c-6 4-8 12-8 20h8v38" />
    </Icon>
  );
}

function MoonIcon() {
  return (
    <Icon>
      <path
        d="M62 20a30 30 0 1 0 18 46A26 26 0 0 1 62 20Z"
        fill="var(--color-butter)"
        stroke="var(--color-paper)"
      />
      <path d="M24 22l3 6 6 3-6 3-3 6-3-6-6-3 6-3Z" stroke="var(--color-paper)" />
    </Icon>
  );
}

function WindowIcon() {
  return (
    <Icon>
      <rect x="18" y="14" width="60" height="68" rx="4" fill="var(--color-paper)" />
      <path d="M48 14v68M18 48h60" />
      <path d="M30 30c4-4 8 4 12 0M54 62c4-4 8 4 12 0" />
    </Icon>
  );
}

function BroomIcon() {
  return (
    <Icon>
      <path d="M66 10 44 52" />
      <path d="M36 48l18 10-6 26c-10 0-24-6-30-14Z" fill="var(--color-paper)" />
      <path d="M30 70l10-14M38 76l8-16" />
    </Icon>
  );
}

function DoorIcon() {
  return (
    <Icon>
      <path d="M26 84V14h44v70" fill="var(--color-paper)" />
      <path d="M14 84h68" />
      <circle cx="60" cy="52" r="3" fill="currentColor" />
      <path d="M40 30h16M40 40h10" />
    </Icon>
  );
}

import { Link } from 'react-router';
import { buttonClasses } from '../ui/buttonClasses';
import { MatchPreview } from './MatchPreview';

export function Hero() {
  return (
    <section className="grid-paper border-b-2 border-ink">
      <div className="mx-auto grid max-w-7xl items-center gap-16 px-5 pt-16 pb-24 md:py-24 lg:grid-cols-[1.15fr_1fr] lg:gap-20">
        <div>
          <h1 className="font-display text-[clamp(44px,7vw,84px)] leading-[0.98] tracking-[-0.01em]">
            Find a flatmate who <span className="marker">lives like you do.</span>
          </h1>

          <p className="mt-7 max-w-[52ch] text-lg leading-relaxed text-ink-soft">
            Tell us when you sleep, how you clean and what you cook. FlatFit matches you with people
            whose everyday life fits yours, before either of you signs an 11-month rent agreement.
          </p>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/signup" className={buttonClasses('primary')}>
              Take the lifestyle quiz
            </Link>
            <Link to="/signup?intent=have-room" className={buttonClasses('outline')}>
              I have a room to fill
            </Link>
          </div>

          <SquiggleArrow />
        </div>

        <div className="mx-auto w-full max-w-md lg:mx-0 lg:justify-self-end">
          <MatchPreview />
        </div>
      </div>
    </section>
  );
}

/** Hand-drawn arrow pointing from the copy to the example match. Decorative. */
function SquiggleArrow() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 220 90"
      className="mt-8 hidden w-56 text-tomato lg:block"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
    >
      <path d="M6 40c30-34 70-34 74-6 4 26-34 30-30 6 5-30 70-30 150 10" />
      <path d="M186 36l16 15-21 6" />
      <text
        x="10"
        y="84"
        fill="var(--color-ink-soft)"
        stroke="none"
        fontSize="15"
        fontStyle="italic"
        fontFamily="Gloock, serif"
      >
        this is what a match looks like
      </text>
    </svg>
  );
}

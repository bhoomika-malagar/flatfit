import { Link } from 'react-router';
import { buttonClasses } from '../ui/buttonClasses';

export function QuizCallout() {
  return (
    <section className="border-b-2 border-ink px-5 py-20">
      <div className="mx-auto max-w-3xl rounded-[28px] border-[3px] border-dashed border-tomato bg-white/60 px-6 py-12 text-center sm:px-12">
        <p className="inline-block rounded-md bg-sky px-3 py-1 text-sm font-semibold">
          Before you sign anything
        </p>
        <h2 className="mx-auto mt-5 max-w-[20ch] font-display text-[clamp(30px,4vw,46px)] leading-[1.08]">
          What kind of flatmate are you, honestly?
        </h2>
        <p className="mx-auto mt-4 max-w-[46ch] text-ink-soft">
          Twelve questions, about three minutes. Your answers become your profile, and the matches
          you see are ranked by them.
        </p>
        <Link to="/signup" className={buttonClasses('primary', 'mt-8')}>
          Take the quiz
        </Link>
      </div>
    </section>
  );
}

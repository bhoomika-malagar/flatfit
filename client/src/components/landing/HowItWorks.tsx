/** The real user journey, in order, so numbering is meaningful here. */
const steps = [
  {
    title: 'Build your profile',
    body: 'Budget, area, move-in date, and the quiz answers about how you actually live.',
  },
  {
    title: 'See who fits',
    body: 'Matches are ranked by compatibility, and every score shows the reasons behind it.',
  },
  {
    title: 'Chat inside FlatFit',
    body: 'Talk it through without giving out your phone number. Block or report anytime.',
  },
  {
    title: 'Meet before you move in',
    body: 'Propose a time and place from the chat. Chai first, rent agreement later.',
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-b-2 border-ink bg-paper-deep">
      <div className="mx-auto max-w-7xl px-5 py-20">
        <h2 className="font-display text-[clamp(34px,4.6vw,56px)] leading-[1.04]">How it works</h2>

        <ol className="mt-12 grid gap-px overflow-hidden rounded-[24px] border-2 border-ink bg-ink sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s, i) => (
            <li key={s.title} className="bg-paper p-7">
              <span className="grid size-11 place-items-center rounded-full border-2 border-ink bg-butter font-display text-xl">
                {i + 1}
              </span>
              <h3 className="mt-6 font-display text-2xl">{s.title}</h3>
              <p className="mt-2 leading-relaxed text-ink-soft">{s.body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

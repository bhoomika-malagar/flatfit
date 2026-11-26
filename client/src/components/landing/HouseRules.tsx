const rules = [
  'Dishes done the same night',
  'Quiet after 11 on weekdays',
  'Guests stay over? Tell me first',
  'Rent split on the 1st, no reminders',
];

/** A taped-up note of house rules, the kind every shared flat ends up writing. */
export function HouseRules() {
  return (
    <section className="grid-paper border-b-2 border-ink">
      <div className="mx-auto grid max-w-7xl items-center gap-14 px-5 py-20 md:grid-cols-[auto_1fr] md:gap-20">
        <figure className="relative mx-auto w-72 -rotate-3 bg-[#fffaf0] p-7 pt-9 shadow-[6px_8px_0_rgb(34_32_28/0.12)]">
          <span
            aria-hidden="true"
            className="absolute -top-3 left-1/2 h-7 w-28 -translate-x-1/2 rotate-2 bg-mint/80"
          />
          <figcaption className="font-display text-xl">House rules, flat 3B</figcaption>
          <ul className="mt-4 space-y-3 text-[15px]">
            {rules.map((r) => (
              <li key={r} className="flex items-start gap-3">
                <span aria-hidden="true" className="mt-0.5 size-4 shrink-0 border-2 border-ink" />
                {r}
              </li>
            ))}
          </ul>
        </figure>

        <div className="max-w-[54ch]">
          <h2 className="font-display text-[clamp(30px,4vw,48px)] leading-[1.06]">
            Most flats write these rules after the first fight.
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">
            People spend weeks comparing phones and then choose a flatmate after one WhatsApp call.
            FlatFit puts the awkward questions up front, so you agree on the rules before you share
            the keys.
          </p>
        </div>
      </div>
    </section>
  );
}

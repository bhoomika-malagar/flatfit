const promises = [
  'Verified profiles',
  'Meet before you move in',
  'No brokerage',
  'Chat without sharing your number',
  'Report and block in one tap',
];

/** Ruled band of promises, separated by asterisks. */
export function PromiseStrip() {
  return (
    <div className="overflow-hidden border-b-2 border-ink bg-tomato text-paper">
      <ul className="mx-auto flex max-w-7xl flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 py-3.5 text-[15px] font-semibold">
        {promises.map((p, i) => (
          <li key={p} className="flex items-center gap-6">
            {i > 0 && (
              <span aria-hidden="true" className="text-butter">
                ✱
              </span>
            )}
            {p}
          </li>
        ))}
      </ul>
    </div>
  );
}

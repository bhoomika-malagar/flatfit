import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { CITY_ALIASES, POPULAR_CITIES } from '@/lib/cities';

/**
 * Searchable picker for all 4,242 Indian cities ("Mysuru, Karnataka").
 * A plain <select> with thousands of options is unusable, so you type to filter.
 *
 * The list (98 KB) is loaded only when this component first appears
 * (dynamic import = code splitting), so it doesn't slow down the first page load.
 *
 * Accessibility: the ARIA "combobox" pattern. ↑/↓ move, Enter picks, Esc closes.
 */

let citiesCache: string[] | null = null;
function useCities() {
  const [cities, setCities] = useState<string[] | null>(citiesCache);
  useEffect(() => {
    if (citiesCache) return;
    void import('@/data/indian-cities.json').then((m) => {
      citiesCache = m.default as string[];
      setCities(citiesCache);
    });
  }, []);
  return cities;
}

/**
 * Ranks matches so the obvious city comes first:
 * 1. exact name ("pune" → Pune, not Pune Division)
 * 2. old names, even half-typed ("banga" → Bengaluru, "myso" → Mysuru)
 * 3. names that start with what you typed
 * 4. names that contain it anywhere
 */
function search(cities: string[], query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const aliasTargets = new Set(
    q.length >= 3
      ? Object.entries(CITY_ALIASES)
          .filter(([old]) => old.startsWith(q))
          .map(([, current]) => current.toLowerCase())
      : [],
  );
  const rank = (c: string) => {
    const lc = c.toLowerCase();
    const name = lc.split(',')[0]!;
    if (name === q || lc === q) return 0;
    if (aliasTargets.has(name)) return 1;
    if (lc.startsWith(q)) return 2;
    if (lc.includes(q)) return 3;
    return -1;
  };
  return cities
    .map((c) => ({ c, r: rank(c) }))
    .filter((x) => x.r >= 0)
    .sort((x, y) => x.r - y.r) // stable sort keeps alphabetical order within a rank
    .slice(0, 40)
    .map((x) => x.c);
}

export function CityPicker({
  value,
  onChange,
  label = 'City',
  error,
  showPopular = false,
}: {
  value: string;
  onChange: (city: string) => void;
  label?: string;
  error?: string;
  showPopular?: boolean;
}) {
  const cities = useCities();
  const id = useId();
  const [query, setQuery] = useState(value);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  // Picked from outside (e.g. a "popular city" chip): show it in the box.
  // This is the "adjust state when a prop changes" pattern, done during render.
  const [lastValue, setLastValue] = useState(value);
  if (value !== lastValue) {
    setLastValue(value);
    if (value) setQuery(value);
  }

  const results = useMemo(() => (cities ? search(cities, query) : []), [cities, query]);

  function pick(city: string) {
    onChange(city);
    setQuery(city);
    setOpen(false);
  }

  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  return (
    <div className="relative">
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={id}
        role="combobox"
        aria-expanded={open && results.length > 0}
        aria-controls={`${id}-list`}
        aria-activedescendant={open && results[active] ? `${id}-opt-${active}` : undefined}
        aria-autocomplete="list"
        aria-invalid={!!error}
        autoComplete="off"
        placeholder={cities ? 'Start typing, e.g. Mysuru or Bangalore' : 'Loading cities…'}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
          if (value) onChange(''); // typing again un-picks the previous city
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => window.setTimeout(() => setOpen(false), 120)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault();
            setOpen(true);
            setActive((a) => Math.min(a + 1, results.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          } else if (e.key === 'Enter' && open && results[active]) {
            e.preventDefault();
            pick(results[active]);
          } else if (e.key === 'Escape') {
            setOpen(false);
          }
        }}
        className={`w-full rounded-xl border-2 bg-white px-4 py-3 text-[15px] outline-none focus:shadow-[0_0_0_3px_var(--color-sky)] ${
          error ? 'border-tomato' : 'border-ink'
        }`}
      />

      {open && query.trim() && (
        <ul
          id={`${id}-list`}
          ref={listRef}
          role="listbox"
          className="absolute z-20 mt-1 max-h-72 w-full overflow-y-auto rounded-xl border-2 border-ink bg-white py-1 shadow-[4px_4px_0_var(--color-ink)]"
        >
          {results.length === 0 ? (
            <li className="px-4 py-2 text-sm text-ink-soft">
              {cities ? 'No city with that name. Check the spelling.' : 'Loading…'}
            </li>
          ) : (
            results.map((c, i) => (
              <li
                key={c}
                id={`${id}-opt-${i}`}
                role="option"
                aria-selected={i === active}
                onMouseDown={(e) => {
                  e.preventDefault(); // keep focus, so blur doesn't close before the click
                  pick(c);
                }}
                onMouseEnter={() => setActive(i)}
                className={`cursor-pointer px-4 py-2 text-[15px] ${i === active ? 'bg-butter' : ''}`}
              >
                <span className="font-semibold">{c.split(', ')[0]}</span>
                <span className="text-ink-soft">, {c.split(', ').slice(1).join(', ')}</span>
              </li>
            ))
          )}
        </ul>
      )}

      {error && <p className="mt-1.5 text-sm text-tomato-deep">{error}</p>}

      {showPopular && (
        <div className="mt-4">
          <p className="mb-2 text-sm text-ink-soft">Popular</p>
          <div className="flex flex-wrap gap-2">
            {POPULAR_CITIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => pick(c)}
                aria-pressed={value === c}
                className={`rounded-pill border-2 border-ink px-3 py-1 text-sm font-semibold ${
                  value === c ? 'bg-ink text-paper' : 'bg-white hover:bg-paper'
                }`}
              >
                {c.split(', ')[0]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

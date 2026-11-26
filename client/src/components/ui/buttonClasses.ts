// Shared button styles, so links and <button>s look identical.
export type Variant = 'primary' | 'outline' | 'ghost';

const base =
  'inline-flex items-center justify-center gap-2 rounded-pill px-6 py-3 text-[15px] font-semibold ' +
  'transition-[transform,background-color,box-shadow] duration-150 active:translate-y-px ' +
  'disabled:pointer-events-none disabled:opacity-50';

const variants: Record<Variant, string> = {
  primary:
    'bg-tomato text-paper shadow-[0_3px_0_var(--color-tomato-deep)] hover:bg-tomato-deep active:shadow-none',
  outline: 'border-2 border-ink text-ink hover:bg-ink hover:text-paper',
  ghost: 'text-ink underline-offset-4 hover:underline',
};

export function buttonClasses(variant: Variant = 'primary', extra = '') {
  return `${base} ${variants[variant]} ${extra}`;
}

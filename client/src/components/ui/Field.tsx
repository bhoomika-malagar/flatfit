import { useState, type ComponentProps } from 'react';

type FieldProps = ComponentProps<'input'> & { label: string; hint?: string; error?: string };

/**
 * Labelled text input with hint/error text wired up for screen readers.
 * Works with React Hook Form: <Field {...register('email')} />
 * (In React 19, `ref` is a normal prop, so no forwardRef needed.)
 *
 * Password fields get an eye button (show/hide), so people can check what they typed.
 */
export function Field({ label, hint, error, id, type, className = '', ...input }: FieldProps) {
  const inputId = id ?? input.name;
  const noteId = `${inputId}-note`;
  const isPassword = type === 'password';
  const [visible, setVisible] = useState(false);

  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          type={isPassword && visible ? 'text' : type}
          className={`w-full rounded-xl border-2 bg-white px-4 py-3 text-[15px] transition-shadow outline-none focus:shadow-[0_0_0_3px_var(--color-sky)] ${
            error ? 'border-tomato' : 'border-ink'
          } ${isPassword ? 'pr-12' : ''} ${className}`}
          aria-invalid={!!error}
          aria-describedby={error || hint ? noteId : undefined}
          {...input}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setVisible((v) => !v)}
            aria-label={visible ? 'Hide password' : 'Show password'}
            title={visible ? 'Hide password' : 'Show password'}
            aria-pressed={visible}
            className="absolute inset-y-0 right-2 my-auto grid size-9 place-items-center rounded-lg text-ink-soft hover:bg-paper hover:text-ink"
          >
            <EyeIcon open={!visible} />
          </button>
        )}
      </div>
      {(error || hint) && (
        <p id={noteId} className={`mt-1.5 text-sm ${error ? 'text-tomato-deep' : 'text-ink-soft'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

function EyeIcon({ open }: { open: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="size-5"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
      <circle cx="12" cy="12" r="3" />
      {!open && <path d="M3 3l18 18" />}
    </svg>
  );
}

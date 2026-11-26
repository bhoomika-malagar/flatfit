import type { ComponentProps } from 'react';

type FieldProps = ComponentProps<'input'> & { label: string; hint?: string; error?: string };

/**
 * Labelled text input with hint/error text wired up for screen readers.
 * Works with React Hook Form: <Field {...register('email')} />
 * (In React 19, `ref` is a normal prop, so no forwardRef needed.)
 */
export function Field({ label, hint, error, id, ...input }: FieldProps) {
  const inputId = id ?? input.name;
  const noteId = `${inputId}-note`;
  return (
    <div>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      <input
        id={inputId}
        className={`w-full rounded-xl border-2 bg-white px-4 py-3 text-[15px] transition-shadow outline-none focus:shadow-[0_0_0_3px_var(--color-sky)] ${
          error ? 'border-tomato' : 'border-ink'
        }`}
        aria-invalid={!!error}
        aria-describedby={error || hint ? noteId : undefined}
        {...input}
      />
      {(error || hint) && (
        <p id={noteId} className={`mt-1.5 text-sm ${error ? 'text-tomato-deep' : 'text-ink-soft'}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

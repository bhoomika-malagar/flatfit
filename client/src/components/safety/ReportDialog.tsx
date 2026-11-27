import { useEffect, useRef, useState } from 'react';
import { buttonClasses } from '../ui/buttonClasses';
import { ApiRequestError } from '@/lib/api';
import { REPORT_REASONS, useBlock, useReport, type ReportReason } from '@/hooks/useSafety';

/**
 * Report a person (optionally about one of their rooms), and optionally block them too.
 * Reports go to the admin queue; nothing is shown to the person reported.
 *
 * Render it ABOVE whatever blocking removes (the chat, the swipe card), so the
 * "Thanks" step stays on screen after the block succeeds.
 */
export function ReportDialog({
  targetUserId,
  targetName,
  listingId,
  onClose,
  onBlocked,
}: {
  targetUserId: string;
  targetName: string;
  listingId?: string;
  onClose: () => void;
  onBlocked?: () => void;
}) {
  const report = useReport();
  const block = useBlock();
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [done, setDone] = useState(false);
  const firstRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  async function submit() {
    if (!reason) return;
    try {
      await report.mutateAsync({ targetUserId, listingId, reason, details });
    } catch (err) {
      // Already reported is fine: we still let them block
      if (!(err instanceof ApiRequestError && err.code === 'CONFLICT')) return;
    }
    if (alsoBlock) await block.mutateAsync(targetUserId);
    setDone(true);
  }

  const error =
    report.error instanceof ApiRequestError && report.error.code !== 'CONFLICT'
      ? report.error
      : null;

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-ink/60 p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="w-full max-w-md rounded-[24px] border-2 border-ink bg-white p-6">
        {done ? (
          <>
            <h2 id="report-title" className="font-display text-3xl">
              Thanks for telling us
            </h2>
            <p className="mt-3 text-ink-soft">
              Our team reviews every report.{' '}
              {alsoBlock && `${targetName} can't see you or message you any more. `}
              If you're ever in danger, call 112.
            </p>
            <button
              onClick={() => (alsoBlock && onBlocked ? onBlocked() : onClose())}
              className={buttonClasses('primary', 'mt-6 w-full')}
            >
              Done
            </button>
          </>
        ) : (
          <>
            <h2 id="report-title" className="font-display text-3xl">
              Report {targetName}
            </h2>
            <p className="mt-1 text-sm text-ink-soft">They won't know who reported them.</p>

            <fieldset className="mt-5 space-y-2">
              <legend className="mb-2 text-sm font-semibold">What happened?</legend>
              {REPORT_REASONS.map((r, i) => (
                <label
                  key={r.value}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border-2 border-ink px-4 py-2.5 text-sm has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt ${
                    reason === r.value ? 'bg-butter' : 'hover:bg-paper'
                  }`}
                >
                  <input
                    ref={i === 0 ? firstRef : undefined}
                    type="radio"
                    name="reason"
                    checked={reason === r.value}
                    onChange={() => setReason(r.value)}
                    className="accent-tomato"
                  />
                  {r.label}
                </label>
              ))}
            </fieldset>

            <label htmlFor="report-details" className="mt-4 mb-1.5 block text-sm font-semibold">
              Anything else we should know? (optional)
            </label>
            <textarea
              id="report-details"
              rows={3}
              maxLength={1000}
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              className="w-full rounded-xl border-2 border-ink px-3 py-2 text-sm"
            />

            <label className="mt-4 flex items-center gap-2 text-sm font-semibold">
              <input
                type="checkbox"
                checked={alsoBlock}
                onChange={(e) => setAlsoBlock(e.target.checked)}
                className="size-4 accent-cobalt"
              />
              Also block {targetName}
            </label>

            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-tomato-deep">
                {error.message}
              </p>
            )}

            <div className="mt-6 flex gap-2">
              <button
                onClick={() => void submit()}
                disabled={!reason || report.isPending || block.isPending}
                className={buttonClasses('primary', 'flex-1')}
              >
                {report.isPending || block.isPending ? 'Sending…' : 'Send report'}
              </button>
              <button onClick={onClose} className={buttonClasses('outline')}>
                Cancel
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

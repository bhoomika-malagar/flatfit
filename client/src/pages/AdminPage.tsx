import { useState } from 'react';
import { AppShell } from '@/components/app/AppShell';
import { PageTitle } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { cld } from '@/lib/upload';
import { DOC_TYPES, REPORT_REASONS } from '@/hooks/useSafety';
import {
  useActOnReport,
  useAdminReports,
  useAdminStats,
  useAdminVerifications,
  useReviewVerification,
  useSetSuspended,
  type AdminReport,
  type AdminVerification,
} from '@/hooks/useAdmin';

const when = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });
const reasonLabel = (r: string) => REPORT_REASONS.find((x) => x.value === r)?.label ?? r;
const docLabel = (d: string) => DOC_TYPES.find((x) => x.value === d)?.label ?? d;

/** Admin only. The server checks the role on every request; this page just shows the queues. */
export function AdminPage() {
  const { data: s } = useAdminStats();

  return (
    <AppShell wide>
      <PageTitle
        title="Admin"
        sub="Review ID checks and reports. Every decision is saved with your name and the time."
      />

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border-2 border-ink bg-ink sm:grid-cols-3 lg:grid-cols-6">
        {[
          ['People', s?.users],
          ['Verified', s && `${s.verifiedPercent}%`],
          ['Active rooms', s?.activeListings],
          ['Matches this week', s?.matchesThisWeek],
          ['ID checks waiting', s?.pendingVerifications],
          ['Open reports', s?.openReports],
        ].map(([label, value]) => (
          <div key={label} className="bg-white p-5">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="mt-1 font-display text-[34px] leading-none tabular-nums">
              {value ?? '–'}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <VerificationQueue />
        <ReportQueue />
      </div>
    </AppShell>
  );
}

function Tabs<T extends string>({
  value,
  options,
  onChange,
}: {
  value: T;
  options: [T, string][];
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex gap-1" role="tablist">
      {options.map(([v, label]) => (
        <button
          key={v}
          role="tab"
          aria-selected={value === v}
          onClick={() => onChange(v)}
          className={`rounded-pill px-3 py-1 text-sm font-semibold ${value === v ? 'bg-ink text-paper' : 'hover:bg-paper'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

/* ─────────────── ID verification ─────────────── */

function VerificationQueue() {
  const [status, setStatus] = useState<AdminVerification['status']>('PENDING');
  const { data, isPending } = useAdminVerifications(status);

  return (
    <section className="rounded-[24px] border-2 border-ink bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink px-6 py-4">
        <h2 className="font-display text-2xl">ID checks</h2>
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            ['PENDING', 'Waiting'],
            ['APPROVED', 'Approved'],
            ['REJECTED', 'Rejected'],
          ]}
        />
      </div>
      {isPending ? (
        <p className="p-6 text-ink-soft">Loading…</p>
      ) : !data?.length ? (
        <p className="p-6 text-ink-soft">Nothing here.</p>
      ) : (
        <ul className="divide-y divide-ink/15">
          {data.map((v) => (
            <VerificationRow key={v.id} v={v} />
          ))}
        </ul>
      )}
    </section>
  );
}

function VerificationRow({ v }: { v: AdminVerification }) {
  const review = useReviewVerification();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState('');

  return (
    <li className="flex flex-wrap gap-4 px-6 py-4">
      {v.docPhotoUrl ? (
        <a
          href={v.docPhotoUrl}
          target="_blank"
          rel="noreferrer"
          className="shrink-0"
          aria-label={`Open ${v.user.name}'s document`}
        >
          <img
            src={cld(v.docPhotoUrl, 240, 160)}
            alt=""
            className="h-20 w-30 rounded-lg border-2 border-ink object-cover"
          />
        </a>
      ) : (
        <span className="grid h-20 w-30 shrink-0 place-items-center rounded-lg border-2 border-dashed border-ink/30 text-center text-xs text-ink-soft">
          Photo deleted
          <br />
          after review
        </span>
      )}
      <div className="min-w-0 flex-1">
        <p className="font-semibold">{v.user.name}</p>
        <p className="text-sm text-ink-soft">
          {docLabel(v.docType)}, sent {when(v.createdAt)}
        </p>
        {v.status !== 'PENDING' && (
          <p className="mt-1 text-sm">
            {v.status === 'APPROVED' ? 'Approved' : 'Rejected'} by{' '}
            {v.reviewedBy?.name ?? 'an admin'}
            {v.reviewedAt && `, ${when(v.reviewedAt)}`}
            {v.note && `: “${v.note}”`}
          </p>
        )}

        {v.status === 'PENDING' &&
          (rejecting ? (
            <div className="mt-3 flex flex-wrap gap-2">
              <input
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Reason shown to them, e.g. photo is blurry"
                className="min-w-0 flex-1 rounded-xl border-2 border-ink px-3 py-1.5 text-sm"
                aria-label="Reason for rejecting"
              />
              <button
                onClick={() =>
                  review.mutate({ id: v.id, status: 'REJECTED', note: note || undefined })
                }
                className="rounded-pill border-2 border-ink bg-tomato-deep px-4 py-1.5 text-sm font-semibold text-paper"
              >
                Reject
              </button>
              <button
                onClick={() => setRejecting(false)}
                className={buttonClasses('ghost', 'px-3 py-1.5 text-sm')}
              >
                Cancel
              </button>
            </div>
          ) : (
            <div className="mt-3 flex gap-2">
              <button
                onClick={() => review.mutate({ id: v.id, status: 'APPROVED' })}
                disabled={review.isPending}
                className={buttonClasses('primary', 'px-4 py-1.5 text-sm')}
              >
                Approve
              </button>
              <button
                onClick={() => setRejecting(true)}
                className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
              >
                Reject…
              </button>
            </div>
          ))}
      </div>
    </li>
  );
}

/* ─────────────── Reports ─────────────── */

function ReportQueue() {
  const [status, setStatus] = useState<AdminReport['status']>('OPEN');
  const { data, isPending } = useAdminReports(status);

  return (
    <section className="rounded-[24px] border-2 border-ink bg-white">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-ink px-6 py-4">
        <h2 className="font-display text-2xl">Reports</h2>
        <Tabs
          value={status}
          onChange={setStatus}
          options={[
            ['OPEN', 'Open'],
            ['RESOLVED', 'Acted on'],
            ['DISMISSED', 'Dismissed'],
          ]}
        />
      </div>
      {isPending ? (
        <p className="p-6 text-ink-soft">Loading…</p>
      ) : !data?.length ? (
        <p className="p-6 text-ink-soft">Nothing here.</p>
      ) : (
        <ul className="divide-y divide-ink/15">
          {data.map((r) => (
            <ReportRow key={r.id} r={r} />
          ))}
        </ul>
      )}
    </section>
  );
}

function ReportRow({ r }: { r: AdminReport }) {
  const act = useActOnReport();
  const setSuspended = useSetSuspended();
  const [confirm, setConfirm] = useState(false);

  return (
    <li className="px-6 py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{reasonLabel(r.reason)}</p>
        <p className="text-xs text-ink-soft">{when(r.createdAt)}</p>
      </div>
      <p className="mt-1 text-sm">
        <span className="text-ink-soft">{r.reporter.name} reported</span> {r.target.name}
        {r.target.isSuspended && (
          <span className="ml-2 rounded-md border-2 border-ink bg-blush px-1.5 text-xs font-bold">
            Suspended
          </span>
        )}
        {r.listing && <span className="text-ink-soft"> about “{r.listing.title}”</span>}
      </p>
      {r.details && <p className="mt-2 rounded-xl bg-paper px-3 py-2 text-sm">“{r.details}”</p>}

      {r.status === 'OPEN' ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {confirm ? (
            <>
              <span className="self-center text-sm">
                Suspend {r.target.name}? They'll be logged out everywhere.
              </span>
              <button
                onClick={() => act.mutate({ id: r.id, action: 'SUSPEND' })}
                className="rounded-pill border-2 border-ink bg-tomato-deep px-4 py-1.5 text-sm font-semibold text-paper"
              >
                Yes, suspend
              </button>
              <button
                onClick={() => setConfirm(false)}
                className={buttonClasses('ghost', 'px-3 py-1.5 text-sm')}
              >
                Cancel
              </button>
            </>
          ) : (
            <>
              <button
                onClick={() => setConfirm(true)}
                className={buttonClasses('primary', 'px-4 py-1.5 text-sm')}
              >
                Suspend {r.target.name.split(' ')[0]}
              </button>
              <button
                onClick={() => act.mutate({ id: r.id, action: 'DISMISS' })}
                className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
              >
                Dismiss
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-sm text-ink-soft">
          <span>
            {r.resolution} by {r.resolvedBy?.name ?? 'an admin'}
            {r.resolvedAt && `, ${when(r.resolvedAt)}`}
          </span>
          {r.target.isSuspended && (
            <button
              onClick={() => setSuspended.mutate({ userId: r.target.id, isSuspended: false })}
              className="font-semibold text-ink underline underline-offset-4"
            >
              Lift suspension
            </button>
          )}
        </div>
      )}
    </li>
  );
}

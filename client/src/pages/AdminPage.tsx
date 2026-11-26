import { useState } from 'react';
import { AppShell } from '@/components/app/AppShell';
import { PageTitle } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { adminQueue } from '@/mocks/data';

type Decision = 'APPROVED' | 'REJECTED';

/** Admin only (role check in Stage 6). GET /api/admin/verifications, /api/admin/reports */
export function AdminPage() {
  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [resolved, setResolved] = useState<string[]>([]);
  const s = adminQueue.stats;

  return (
    <AppShell wide>
      <PageTitle
        title="Admin"
        sub="Review ID verifications and reports. Every action is logged with your name."
      />

      <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-[20px] border-2 border-ink bg-ink lg:grid-cols-4">
        {[
          ['People signed up', s.users.toLocaleString('en-IN')],
          ['Verified', `${s.verified}%`],
          ['Matches this week', s.matchesThisWeek],
          ['Open reports', s.openReports],
        ].map(([label, value]) => (
          <div key={label} className="bg-white p-5">
            <dt className="text-sm text-ink-soft">{label}</dt>
            <dd className="mt-1 font-display text-[36px] leading-none tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="rounded-[24px] border-2 border-ink bg-white">
          <h2 className="border-b-2 border-ink px-6 py-4 font-display text-2xl">
            Verification requests
          </h2>
          <ul className="divide-y divide-ink/15">
            {adminQueue.verifications.map((v) => (
              <li key={v.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
                <div className="flex-1">
                  <p className="font-semibold">{v.name}</p>
                  <p className="text-sm text-ink-soft">
                    {v.docType}, submitted {v.submitted}
                  </p>
                </div>
                {decisions[v.id] ? (
                  <span
                    className={`rounded-pill border-2 border-ink px-3 py-1 text-sm font-bold ${
                      decisions[v.id] === 'APPROVED' ? 'bg-mint' : 'bg-blush'
                    }`}
                  >
                    {decisions[v.id] === 'APPROVED' ? 'Approved' : 'Rejected'}
                  </span>
                ) : (
                  <div className="flex gap-2">
                    <button
                      onClick={() => setDecisions((d) => ({ ...d, [v.id]: 'APPROVED' }))}
                      className={buttonClasses('primary', 'px-4 py-1.5 text-sm')}
                    >
                      Approve
                    </button>
                    <button
                      onClick={() => setDecisions((d) => ({ ...d, [v.id]: 'REJECTED' }))}
                      className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
                    >
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-[24px] border-2 border-ink bg-white">
          <h2 className="border-b-2 border-ink px-6 py-4 font-display text-2xl">Reports</h2>
          <ul className="divide-y divide-ink/15">
            {adminQueue.reports.map((r) => {
              const done = r.status === 'RESOLVED' || resolved.includes(r.id);
              return (
                <li key={r.id} className="flex flex-wrap items-center gap-3 px-6 py-4">
                  <div className="flex-1">
                    <p className="font-semibold">{r.reason}</p>
                    <p className="text-sm text-ink-soft">
                      {r.reporter} reported {r.target}
                    </p>
                  </div>
                  {done ? (
                    <span className="rounded-pill border-2 border-ink bg-paper-deep px-3 py-1 text-sm font-bold">
                      Resolved
                    </span>
                  ) : (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setResolved((x) => [...x, r.id])}
                        className={buttonClasses('primary', 'px-4 py-1.5 text-sm')}
                      >
                        Suspend {r.target}
                      </button>
                      <button
                        onClick={() => setResolved((x) => [...x, r.id])}
                        className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      </div>
    </AppShell>
  );
}

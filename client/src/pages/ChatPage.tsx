import { needsPaymentWarning } from '@/lib/safety';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ReportDialog } from '@/components/safety/ReportDialog';
import { AppShell } from '@/components/app/AppShell';
import { Avatar } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { colorFor } from '@/lib/profile';
import { getSocket, useTypingStore } from '@/lib/socket';
import { useAuthStore } from '@/store/auth';
import { useMatches, type Match } from '@/hooks/useMatching';
import {
  useDeleteMessage,
  useMarkRead,
  useMeetups,
  useMessages,
  useProposeMeetup,
  useRespondMeetup,
  useSendMessage,
  type ChatMessage,
  type Meetup,
} from '@/hooks/useChat';

const time = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
const dayTime = (iso: string) =>
  new Date(iso).toLocaleString('en-IN', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

/** Chat list + one conversation. Every match is a conversation. */
export function ChatPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: matches, isPending } = useMatches();
  const active = matches?.find((m) => m.id === id);
  const [reporting, setReporting] = useState<{ userId: string; name: string } | null>(null);

  return (
    <AppShell wide>
      <div className="grid h-[calc(100dvh-190px)] min-h-[520px] overflow-hidden rounded-[24px] border-2 border-ink bg-white md:h-[calc(100dvh-160px)] md:grid-cols-[320px_1fr]">
        <aside
          className={`overflow-y-auto border-ink md:border-r-2 ${id ? 'hidden md:block' : ''}`}
          aria-label="Conversations"
        >
          <h1 className="border-b-2 border-ink px-5 py-4 font-display text-2xl">Chats</h1>
          {isPending ? (
            <p className="p-5 text-ink-soft">Loading…</p>
          ) : !matches?.length ? (
            <div className="p-6 text-sm">
              <p>You can chat with people once you've matched.</p>
              <Link to="/discover" className={buttonClasses('primary', 'mt-4 px-4 py-2')}>
                Go to Discover
              </Link>
            </div>
          ) : (
            <ul>
              {matches.map((m) => (
                <ConversationRow key={m.id} match={m} active={m.id === id} />
              ))}
            </ul>
          )}
        </aside>

        {active ? (
          <Thread key={active.id} match={active} onReport={setReporting} />
        ) : id && !isPending ? (
          <div className="grid place-items-center p-10 text-center">
            <div>
              <p className="font-display text-2xl">This chat isn't available</p>
              <p className="mt-2 text-ink-soft">You may have unmatched.</p>
              <Link to="/chat" className={buttonClasses('outline', 'mt-5 px-4 py-2')}>
                Back to chats
              </Link>
            </div>
          </div>
        ) : (
          <div className="hidden place-items-center p-10 text-center md:grid">
            <div>
              <p className="font-display text-3xl">Pick a chat</p>
              <p className="mt-2 text-ink-soft">
                Your phone number stays private. All messages stay inside FlatFit.
              </p>
            </div>
          </div>
        )}
      </div>

      {reporting && (
        <ReportDialog
          targetUserId={reporting.userId}
          targetName={reporting.name}
          onClose={() => setReporting(null)}
          onBlocked={() => {
            setReporting(null);
            navigate('/chat', { replace: true });
          }}
        />
      )}
    </AppShell>
  );
}

function ConversationRow({ match: m, active }: { match: Match; active: boolean }) {
  const me = useAuthStore((s) => s.user)!;
  const last = m.lastMessage;
  const preview = !last
    ? `You matched, ${m.score}% fit. Say hi!`
    : last.deletedAt
      ? 'Message deleted'
      : `${last.senderId === me.id ? 'You: ' : ''}${last.body}`;

  return (
    <li>
      <Link
        to={`/chat/${m.id}`}
        className={`flex items-center gap-3 border-b border-ink/15 px-5 py-4 ${
          active ? 'bg-butter/50' : 'hover:bg-paper'
        }`}
      >
        <Avatar
          name={m.other.name}
          color={colorFor(m.other.userId)}
          size={46}
          verified={m.other.isVerified}
          photoUrl={m.other.photoUrl}
        />
        <span className="min-w-0 flex-1">
          <span className="flex justify-between gap-2">
            <span className="font-semibold">{m.other.name.split(' ')[0]}</span>
            {last && <span className="text-xs text-ink-soft">{time(last.createdAt)}</span>}
          </span>
          <span
            className={`block truncate text-sm ${m.unread ? 'font-semibold' : 'text-ink-soft'}`}
          >
            {preview}
          </span>
        </span>
        {m.unread > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-tomato text-[11px] font-bold text-paper">
            {m.unread}
            <span className="sr-only"> unread</span>
          </span>
        )}
      </Link>
    </li>
  );
}

function Thread({
  match,
  onReport,
}: {
  match: Match;
  onReport: (who: { userId: string; name: string }) => void;
}) {
  const me = useAuthStore((s) => s.user)!;
  const other = match.other;
  const first = other.name.split(' ')[0] ?? other.name;

  const messagesQuery = useMessages(match.id);
  const send = useSendMessage(match.id);
  const del = useDeleteMessage(match.id);
  const markRead = useMarkRead(match.id);
  const [showMeetupForm, setShowMeetupForm] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const lastTypingSent = useRef(0);

  // Pages are newest-first; flip them so the oldest message is at the top
  const messages: ChatMessage[] = (messagesQuery.data?.pages ?? [])
    .slice()
    .reverse()
    .flatMap((p) => p.messages);
  const newestId = messages.at(-1)?.id;
  const lastMine = [...messages].reverse().find((m) => m.senderId === me.id && !m.deletedAt);

  // Scroll to the newest message, and mark the chat read whenever something new arrives
  const markReadRef = useRef(markRead.mutate);
  useEffect(() => {
    markReadRef.current = markRead.mutate;
  });
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
    if (newestId) markReadRef.current();
  }, [newestId]);

  const isTyping = useIsTyping(match.id);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('body') as HTMLInputElement;
    const body = input.value.trim();
    if (!body) return;
    send.mutate(body, { onSuccess: () => (input.value = '') });
  }

  function onType() {
    // Tell the other person we're typing, at most once every 2 seconds
    if (Date.now() - lastTypingSent.current > 2000) {
      getSocket()?.emit('typing', { matchId: match.id });
      lastTypingSent.current = Date.now();
    }
  }

  return (
    <section className="flex min-h-0 flex-col" aria-label={`Chat with ${first}`}>
      <header className="flex items-center gap-3 border-b-2 border-ink px-5 py-3">
        <Link to="/chat" className="mr-1 text-xl md:hidden" aria-label="Back to chats">
          ←
        </Link>
        <Avatar
          name={other.name}
          color={colorFor(other.userId)}
          size={42}
          verified={other.isVerified}
          photoUrl={other.photoUrl}
        />
        <div className="flex-1">
          <p className="font-semibold">{other.name}</p>
          <p className="text-xs text-ink-soft" aria-live="polite">
            {isTyping ? `${first} is typing…` : `${match.score}% lifestyle fit`}
          </p>
        </div>
        <button
          onClick={() => onReport({ userId: other.userId, name: first })}
          className="rounded-pill px-3 py-1.5 text-sm font-semibold text-ink-soft hover:bg-paper hover:text-ink"
        >
          Report or block
        </button>
      </header>

      <MeetupBar matchId={match.id} otherName={first} />

      <div className="grid-paper flex-1 space-y-3 overflow-y-auto px-5 py-6">
        {messagesQuery.hasNextPage && (
          <div className="text-center">
            <button
              onClick={() => messagesQuery.fetchNextPage()}
              disabled={messagesQuery.isFetchingNextPage}
              className="rounded-pill border-2 border-ink bg-white px-4 py-1.5 text-sm font-semibold"
            >
              {messagesQuery.isFetchingNextPage ? 'Loading…' : 'Load earlier messages'}
            </button>
          </div>
        )}

        {messagesQuery.isPending ? (
          <p className="text-center text-ink-soft">Loading messages…</p>
        ) : messages.length === 0 ? (
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-dashed border-ink/30 bg-white/80 p-5 text-center text-sm">
            <p className="font-display text-xl">Say hi to {first}</p>
            <p className="mt-1 text-ink-soft">
              Tip: ask about the things your match flagged, like guests or sleep times.
            </p>
          </div>
        ) : (
          messages.map((m) => {
            const mine = m.senderId === me.id;
            return (
              <div
                key={m.id}
                className={`group flex items-end gap-2 ${mine ? 'justify-end' : 'justify-start'}`}
              >
                {mine && !m.deletedAt && (
                  <button
                    onClick={() => del.mutate(m.id)}
                    className="text-xs text-ink-soft opacity-0 group-hover:opacity-100 focus:opacity-100"
                    aria-label="Delete message"
                  >
                    Delete
                  </button>
                )}
                <div className="flex max-w-[75%] flex-col">
                  <p
                    className={`rounded-2xl border-2 border-ink px-4 py-2.5 leading-snug break-words ${
                      mine ? 'rounded-br-md bg-sky' : 'rounded-bl-md bg-white'
                    } ${m.deletedAt ? 'italic text-ink-soft' : ''}`}
                  >
                    {m.deletedAt ? 'Message deleted' : m.body}
                    <span className="mt-1 block text-right text-[11px] text-ink-soft">
                      {time(m.createdAt)}
                      {mine && m.id === lastMine?.id && m.readAt && ', seen'}
                    </span>
                  </p>
                  {/* Rental scams usually start with "pay a token amount to block the room" */}
                  {!mine && !m.deletedAt && needsPaymentWarning(m.body) && (
                    <p
                      role="note"
                      className="mt-1.5 rounded-xl border-2 border-ink bg-butter px-3 py-2 text-xs leading-snug"
                    >
                      <strong>Asked to pay?</strong> Visit the flat and meet in person before you
                      send any money. If something feels off, report it from the menu above.
                    </p>
                  )}
                </div>
              </div>
            );
          })
        )}
        <div ref={endRef} />
      </div>

      {showMeetupForm && <MeetupForm matchId={match.id} onDone={() => setShowMeetupForm(false)} />}

      <form onSubmit={onSubmit} className="flex items-center gap-2 border-t-2 border-ink p-3">
        <button
          type="button"
          onClick={() => setShowMeetupForm((s) => !s)}
          aria-expanded={showMeetupForm}
          className="grid size-11 shrink-0 place-items-center rounded-full border-2 border-ink text-lg hover:bg-butter"
          aria-label="Propose a meet-up"
          title="Propose a meet-up"
        >
          ☕
        </button>
        <label htmlFor="body" className="sr-only">
          Message
        </label>
        <input
          id="body"
          name="body"
          autoComplete="off"
          maxLength={2000}
          onChange={onType}
          placeholder={`Message ${first}`}
          className="min-w-0 flex-1 rounded-pill border-2 border-ink bg-paper px-4 py-2.5 outline-none focus:bg-white"
        />
        <button disabled={send.isPending} className={buttonClasses('primary', 'px-5 py-2.5')}>
          Send
        </button>
      </form>
    </section>
  );
}

/** True for 3 seconds after the other person's last "typing" signal. */
function useIsTyping(matchId: string) {
  const at = useTypingStore((s) => s.typingAt[matchId] ?? 0);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!at) return;
    // Re-render now (to show it) and again just after 3 s (to hide it)
    const show = window.setTimeout(() => setNow(Date.now()), 0);
    const hide = window.setTimeout(() => setNow(Date.now()), 3100);
    return () => {
      window.clearTimeout(show);
      window.clearTimeout(hide);
    };
  }, [at]);
  return at > 0 && now - at < 3000;
}

/** Pending and accepted meet-ups, pinned above the messages. */
function MeetupBar({ matchId, otherName }: { matchId: string; otherName: string }) {
  const me = useAuthStore((s) => s.user)!;
  const { data: meetups } = useMeetups(matchId);
  const respond = useRespondMeetup(matchId);
  const visible = (meetups ?? []).filter(
    (m) => m.status === 'PENDING' || (m.status === 'ACCEPTED' && new Date(m.startsAt) > new Date()),
  );
  if (!visible.length) return null;

  return (
    <div className="space-y-2 border-b-2 border-dashed border-tomato/50 bg-butter/30 px-5 py-3">
      {visible.map((m: Meetup) => {
        const mine = m.proposedById === me.id;
        return (
          <div key={m.id} className="flex flex-wrap items-center gap-3 text-sm">
            <span aria-hidden="true">☕</span>
            <p className="flex-1">
              <span className="font-semibold">
                {m.status === 'ACCEPTED'
                  ? 'Meet-up confirmed'
                  : mine
                    ? `Waiting for ${otherName}`
                    : `${otherName} wants to meet`}
                :
              </span>{' '}
              {dayTime(m.startsAt)} at {m.place}
            </p>
            {m.status === 'PENDING' && !mine && (
              <>
                <button
                  onClick={() => respond.mutate({ id: m.id, status: 'ACCEPTED' })}
                  className={buttonClasses('primary', 'px-4 py-1.5 text-sm')}
                >
                  Accept
                </button>
                <button
                  onClick={() => respond.mutate({ id: m.id, status: 'DECLINED' })}
                  className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
                >
                  Decline
                </button>
              </>
            )}
            {mine && (
              <button
                onClick={() => respond.mutate({ id: m.id, status: 'CANCELLED' })}
                className="text-sm font-semibold underline"
              >
                Cancel
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MeetupForm({ matchId, onDone }: { matchId: string; onDone: () => void }) {
  const propose = useProposeMeetup(matchId);
  const [place, setPlace] = useState('');
  const [when, setWhen] = useState('');

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        propose.mutate({ place, startsAt: new Date(when).toISOString() }, { onSuccess: onDone });
      }}
      className="grid gap-3 border-t-2 border-ink bg-butter/30 p-4 sm:grid-cols-[1fr_auto_auto]"
    >
      <label className="text-sm font-semibold">
        Where?
        <input
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          placeholder="Café Coffee Day, Vidyanagar"
          required
          minLength={3}
          className="mt-1 w-full rounded-xl border-2 border-ink bg-white px-3 py-2 font-normal"
        />
      </label>
      <label className="text-sm font-semibold">
        When?
        <input
          type="datetime-local"
          value={when}
          onChange={(e) => setWhen(e.target.value)}
          required
          className="mt-1 w-full rounded-xl border-2 border-ink bg-white px-3 py-2 font-normal"
        />
      </label>
      <div className="flex items-end gap-2">
        <button disabled={propose.isPending} className={buttonClasses('primary', 'px-4 py-2')}>
          Propose
        </button>
        <button type="button" onClick={onDone} className={buttonClasses('ghost', 'px-3 py-2')}>
          Cancel
        </button>
      </div>
      {propose.error && (
        <p role="alert" className="text-sm text-tomato-deep sm:col-span-3">
          {propose.error.message}
        </p>
      )}
    </form>
  );
}

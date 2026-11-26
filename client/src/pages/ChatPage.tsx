import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { AppShell } from '@/components/app/AppShell';
import { Avatar } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { conversations, getPerson, type Message } from '@/mocks/data';

/**
 * Chat: conversation list + thread.
 * Stage 5 swaps the local state for Socket.io events (message:new, typing, read).
 */
export function ChatPage() {
  const { id } = useParams();
  const active = conversations.find((c) => c.id === id);

  return (
    <AppShell wide>
      <div className="grid h-[calc(100dvh-190px)] min-h-[520px] overflow-hidden rounded-[24px] border-2 border-ink bg-white md:h-[calc(100dvh-160px)] md:grid-cols-[320px_1fr]">
        <aside
          className={`border-ink md:border-r-2 ${active ? 'hidden md:block' : ''}`}
          aria-label="Conversations"
        >
          <h1 className="border-b-2 border-ink px-5 py-4 font-display text-2xl">Chats</h1>
          <ul>
            {conversations.map((c) => {
              const p = getPerson(c.personId)!;
              const last = c.messages.at(-1)!;
              return (
                <li key={c.id}>
                  <Link
                    to={`/chat/${c.id}`}
                    className={`flex items-center gap-3 border-b border-ink/15 px-5 py-4 ${
                      c.id === id ? 'bg-butter/50' : 'hover:bg-paper'
                    }`}
                  >
                    <Avatar name={p.name} color={p.color} size={46} verified={p.verified} />
                    <span className="min-w-0 flex-1">
                      <span className="flex justify-between gap-2">
                        <span className="font-semibold">{p.name}</span>
                        <span className="text-xs text-ink-soft">{last.time}</span>
                      </span>
                      <span className="block truncate text-sm text-ink-soft">{last.body}</span>
                    </span>
                    {c.unread > 0 && (
                      <span className="grid size-5 place-items-center rounded-full bg-tomato text-[11px] font-bold text-paper">
                        {c.unread}
                      </span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </aside>

        {active ? (
          <Thread key={active.id} conversationId={active.id} />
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
    </AppShell>
  );
}

function Thread({ conversationId }: { conversationId: string }) {
  const convo = conversations.find((c) => c.id === conversationId)!;
  const person = getPerson(convo.personId)!;
  const [messages, setMessages] = useState<Message[]>(convo.messages);
  const [meetup, setMeetup] = useState(convo.meetup);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [messages]);

  function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem('body') as HTMLInputElement;
    const body = input.value.trim();
    if (!body) return;
    setMessages((m) => [...m, { id: crypto.randomUUID(), from: 'me', body, time: 'Now' }]);
    input.value = '';
  }

  return (
    <section className="flex min-h-0 flex-col" aria-label={`Chat with ${person.name}`}>
      <header className="flex items-center gap-3 border-b-2 border-ink px-5 py-3">
        <Link to="/chat" className="mr-1 text-xl md:hidden" aria-label="Back to chats">
          ←
        </Link>
        <Avatar name={person.name} color={person.color} size={42} verified={person.verified} />
        <div className="flex-1">
          <p className="font-semibold">{person.name}</p>
          <p className="text-xs text-ink-soft">{person.score}% fit, online now</p>
        </div>
        <button
          className="rounded-pill px-3 py-1.5 text-sm font-semibold hover:bg-paper"
          aria-label="Report or block"
        >
          ⋯
        </button>
      </header>

      <div className="grid-paper flex-1 space-y-3 overflow-y-auto px-5 py-6" aria-live="polite">
        {messages.map((m) => (
          <div key={m.id} className={`flex ${m.from === 'me' ? 'justify-end' : 'justify-start'}`}>
            <p
              className={`max-w-[75%] rounded-2xl border-2 border-ink px-4 py-2.5 leading-snug ${
                m.from === 'me' ? 'rounded-br-md bg-sky' : 'rounded-bl-md bg-white'
              }`}
            >
              {m.body}
              <span className="mt-1 block text-right text-[11px] text-ink-soft">{m.time}</span>
            </p>
          </div>
        ))}

        {meetup && (
          <div className="mx-auto max-w-sm rounded-2xl border-2 border-dashed border-tomato bg-white p-5 text-center">
            <p className="text-sm font-semibold text-tomato-deep">
              {meetup.status === 'ACCEPTED'
                ? 'Meet-up confirmed'
                : `${person.name} proposed a meet-up`}
            </p>
            <p className="mt-2 font-display text-xl">{meetup.when}</p>
            <p className="text-sm text-ink-soft">{meetup.place}</p>
            {meetup.status === 'PENDING' && (
              <div className="mt-4 flex justify-center gap-2">
                <button
                  onClick={() => setMeetup({ ...meetup, status: 'ACCEPTED' })}
                  className={buttonClasses('primary', 'px-4 py-2')}
                >
                  Accept
                </button>
                <button className={buttonClasses('outline', 'px-4 py-2')}>
                  Suggest another time
                </button>
              </div>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form onSubmit={send} className="flex items-center gap-2 border-t-2 border-ink p-3">
        <button
          type="button"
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
          placeholder={`Message ${person.name}`}
          className="min-w-0 flex-1 rounded-pill border-2 border-ink bg-paper px-4 py-2.5 outline-none focus:bg-white"
        />
        <button className={buttonClasses('primary', 'px-5 py-2.5')}>Send</button>
      </form>
    </section>
  );
}

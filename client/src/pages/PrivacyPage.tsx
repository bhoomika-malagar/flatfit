import type { ReactNode } from 'react';
import { SiteHeader } from '@/components/layout/SiteHeader';
import { SiteFooter } from '@/components/layout/SiteFooter';

const CONTACT = 'flatfit.in@gmail.com';
const UPDATED = '30 November 2026';

/**
 * Plain-language privacy policy. Public (Google needs a link to it to publish
 * the app's sign-in and email setup), and linked from the footer.
 * Every statement here describes what the code actually does.
 */
export function PrivacyPage() {
  return (
    <>
      <SiteHeader />
      <main className="grid-paper border-b-2 border-ink">
        <article className="mx-auto max-w-[68ch] px-5 py-16 leading-relaxed">
          <h1 className="font-display text-[clamp(40px,6vw,64px)] leading-none">Privacy policy</h1>
          <p className="mt-4 text-ink-soft">Last updated {UPDATED}</p>
          <p className="mt-6">
            FlatFit helps people in India find compatible flatmates and rooms. This page explains
            what we keep about you, who can see it, and how to delete it. FlatFit is a student
            portfolio project: we don't sell data, show ads, or use tracking or analytics tools.
          </p>

          <Section title="What we keep">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong>Account:</strong> your name, email and a scrambled (hashed) version of your
                password. We can't see your password. If you use Google sign-in, we get your name,
                email and Google account ID from Google, and nothing else.
              </li>
              <li>
                <strong>Profile and quiz:</strong> age, what you do, city, budget, move-in date,
                preferred areas, bio, and your answers about food, sleep, smoking, tidiness and
                guests.
              </li>
              <li>
                <strong>Photos:</strong> your profile photo and room photos, stored with our image
                host, Cloudinary.
              </li>
              <li>
                <strong>Rooms you post:</strong> details, photos, and optionally a street address,
                PIN code and map pin.
              </li>
              <li>
                <strong>Activity:</strong> who you liked or passed, your matches, chat messages,
                meet-up plans, reports and blocks, and when you were last active.
              </li>
              <li>
                <strong>ID verification:</strong> if you ask to be verified, the photo of your ID is
                reviewed by an admin and then deleted. We only keep that you're verified.
              </li>
            </ul>
          </Section>

          <Section title="Who can see what">
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Other members see your name, photo, age, what you do, city, budget, move-in date,
                bio and quiz answers, so they can judge if you'd get along. Never your email.
              </li>
              <li>
                A room's exact map pin and street address are shown only to the owner and people
                they've matched with. Everyone else sees an area about 1 km wide.
              </li>
              <li>Messages are visible only to the two people in the chat.</li>
              <li>
                FlatFit admins see reports (who reported whom, the reason and any details you wrote)
                and ID photos sent for verification, so they can keep people safe.
              </li>
              <li>People you block can't see you, and you won't see them.</li>
            </ul>
          </Section>

          <Section title="Services we use">
            <ul className="list-disc space-y-2 pl-5">
              <li>Neon (database), Render (server) and Vercel (website) to run FlatFit.</li>
              <li>Cloudinary to store and resize photos.</li>
              <li>Gmail to send sign-up and password-reset codes.</li>
              <li>Google, only if you choose to sign in with Google.</li>
              <li>
                OpenStreetMap for maps. When a map loads, your browser fetches map images from
                OpenStreetMap.
              </li>
            </ul>
            <p className="mt-3">
              Your location is used only when you tap &ldquo;Use my current location&rdquo; while
              placing a room pin. It isn't stored unless you save the room.
            </p>
          </Section>

          <Section title="Cookies">
            <p>
              One cookie keeps you logged in. It can't be read by websites or scripts. There are no
              advertising or tracking cookies.
            </p>
          </Section>

          <Section title="How long we keep it">
            <p>
              Room listings are archived after 60 days. Everything else stays until you delete your
              account. People inactive for 60 days stop appearing in other people&rsquo;s matches.
            </p>
          </Section>

          <Section title="Deleting your data">
            <p>
              Go to <strong>Profile → Account → Delete my account</strong>. This permanently deletes
              your account, profile, rooms, photos, likes, matches and messages. Reports about other
              people that you made are deleted too.
            </p>
          </Section>

          <Section title="Contact">
            <p>
              Questions or requests:{' '}
              <a className="font-semibold underline underline-offset-4" href={`mailto:${CONTACT}`}>
                {CONTACT}
              </a>
            </p>
          </Section>
        </article>
      </main>
      <SiteFooter />
    </>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-3xl">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

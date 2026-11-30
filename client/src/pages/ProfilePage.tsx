import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useForm, useWatch } from 'react-hook-form';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { AppShell } from '@/components/app/AppShell';
import { Avatar, Chip, VerifiedTick } from '@/components/app/bits';
import { buttonClasses } from '@/components/ui/buttonClasses';
import { Field } from '@/components/ui/Field';
import { FLATS, type FlatsKey } from '@/lib/flats';
import {
  answerLabel,
  colorFor,
  formatDate,
  rupees,
  shortCity,
  type Profile,
  STAY_CHIP,
} from '@/lib/profile';
import { api, ApiRequestError } from '@/lib/api';
import { useAuthStore } from '@/store/auth';
import { useLogout } from '@/hooks/useAuth';
import { useMyProfile, useUpdateProfile } from '@/hooks/useProfile';
import { CityPicker } from '@/components/ui/CityPicker';
import { checkUpcoming, dateLimits } from '@/lib/dates';
import { CONTACT_INFO_MESSAGE, findContactInfo } from '@/lib/safety';
import { uploadImage } from '@/lib/upload';
import {
  DOC_TYPES,
  useBlocked,
  useMyVerification,
  useRequestVerification,
  useUnblock,
  type DocType,
} from '@/hooks/useSafety';

/** Your own profile. GET / PATCH /api/profiles/me */
export function ProfilePage() {
  const user = useAuthStore((s) => s.user)!;
  const { data: profile, isPending, isError } = useMyProfile();
  const [editing, setEditing] = useState(false);

  if (isPending) return <AppShell>Loading your profile…</AppShell>;
  if (isError) return <AppShell>Couldn't load your profile. Refresh to try again.</AppShell>;

  return (
    <AppShell>
      {/*
        Phones: profile → how you live → account, in one column.
        Wide screens: profile and account stacked on the left, how you live on the right.
      */}
      <div className="grid items-start gap-8 lg:grid-cols-[1fr_1.3fr]">
        <section className="h-fit rounded-[28px] border-2 border-ink bg-white lg:col-start-1 lg:row-start-1">
          <div className="grid-paper rounded-t-[26px] border-b-2 border-ink bg-butter/60 px-6 pt-8 pb-6">
            <div className="flex items-end gap-4">
              <Avatar
                name={user.name}
                color={colorFor(user.id)}
                size={96}
                verified={user.isVerified}
                photoUrl={profile?.photoUrl}
              />
              {profile && <ProfilePhotoButtons profile={profile} />}
            </div>
            <h1 className="mt-5 font-display text-[40px] leading-none">
              {user.name}
              {profile && `, ${profile.age}`}
            </h1>
            <p className="mt-2 text-ink-soft">{profile?.occupation ?? user.email}</p>
          </div>

          <div className="space-y-5 p-6">
            {!profile ? (
              <>
                <p>Take the lifestyle quiz so we can find people who live like you.</p>
                <Link to="/onboarding" className={buttonClasses('primary', 'w-full')}>
                  Take the quiz
                </Link>
              </>
            ) : editing ? (
              <EditProfileForm profile={profile} onDone={() => setEditing(false)} />
            ) : (
              <>
                {profile.bio && <p className="leading-relaxed">{profile.bio}</p>}
                <div className="flex flex-wrap gap-2">
                  <Chip tone="solid">
                    {rupees(profile.budgetMin)}–{rupees(profile.budgetMax)}
                  </Chip>
                  <Chip>Moving {formatDate(profile.moveInDate)}</Chip>
                  <Chip>{STAY_CHIP[profile.stayLength]}</Chip>
                  <Chip>{shortCity(profile.city)}</Chip>
                  {profile.areas.map((a) => (
                    <Chip key={a}>{a}</Chip>
                  ))}
                </div>
                <div className="flex gap-2 pt-2">
                  <button
                    onClick={() => setEditing(true)}
                    className={buttonClasses('primary', 'flex-1')}
                  >
                    Edit profile
                  </button>
                  <Link to="/onboarding" className={buttonClasses('outline')}>
                    Retake quiz
                  </Link>
                </div>
              </>
            )}
          </div>
        </section>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {profile && <HowYouLive profile={profile} />}
        </div>

        <div className="space-y-8 lg:col-start-1 lg:row-start-2">
          {user.isVerified ? (
            <section className="flex flex-wrap items-center gap-4 rounded-[24px] border-2 border-ink bg-sky/40 p-6">
              <VerifiedTick className="size-10" />
              <div className="flex-1">
                <h2 className="font-display text-2xl">You're verified</h2>
                <p className="text-sm text-ink-soft">
                  We only keep that you're verified, never the ID itself.
                </p>
              </div>
            </section>
          ) : (
            <GetVerified />
          )}

          <BlockedPeople />

          <AccountSettings />
        </div>
      </div>
    </AppShell>
  );
}

function HowYouLive({ profile }: { profile: Profile }) {
  const rows: { key: FlatsKey; lines: string[] }[] = [
    {
      key: 'food',
      lines: [
        answerLabel('food', profile.food),
        `Cooks: ${answerLabel('cooking', profile.cooking).toLowerCase()}`,
      ],
    },
    {
      key: 'lights',
      lines: [
        `Asleep ${answerLabel('sleep', profile.sleep).toLowerCase()}`,
        `Works from home: ${answerLabel('wfh', profile.wfh).toLowerCase()}`,
      ],
    },
    {
      key: 'air',
      lines: [
        `Smoking: ${answerLabel('smoking', profile.smoking).toLowerCase()}`,
        `Drinking: ${answerLabel('drinking', profile.drinking).toLowerCase()}`,
      ],
    },
    {
      key: 'tidiness',
      lines: [
        `Dishes: ${answerLabel('dishes', profile.dishes).toLowerCase()}`,
        `Cleaning: ${answerLabel('cleaning', profile.cleaning).toLowerCase()}`,
      ],
    },
    {
      key: 'social',
      lines: [
        `Guests: ${answerLabel('guests', profile.guests).toLowerCase()}`,
        `Pets: ${answerLabel('pets', profile.pets).toLowerCase()}`,
      ],
    },
  ];

  return (
    <section>
      <h2 className="font-display text-3xl">How you live</h2>
      <p className="mt-1 text-ink-soft">
        This is what other people see, and what your matches are scored on.
      </p>
      <ul className="mt-5 grid gap-3">
        {rows.map(({ key, lines }) => (
          <li
            key={key}
            className="flex items-center gap-4 rounded-2xl border-2 border-ink bg-white p-4"
          >
            <span
              aria-hidden="true"
              className="grid size-12 shrink-0 place-items-center rounded-xl border-2 border-ink text-2xl font-black"
              style={{ background: FLATS[key].color, color: FLATS[key].ink, fontStretch: '125%' }}
            >
              {FLATS[key].letter}
            </span>
            <span>
              <span className="block text-sm text-ink-soft">{FLATS[key].name}</span>
              <span className="font-semibold">{lines[0]}</span>
              <span className="block text-sm">{lines[1]}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

type EditValues = {
  city: string;
  occupation: string;
  bio: string;
  areas: string;
  budgetMin: string;
  budgetMax: string;
  moveInDate: string;
};

function EditProfileForm({ profile, onDone }: { profile: Profile; onDone: () => void }) {
  const update = useUpdateProfile();
  const {
    register,
    handleSubmit,
    setError,
    setValue,
    control,
    formState: { errors, isSubmitting },
  } = useForm<EditValues>({
    defaultValues: {
      city: profile.city,
      occupation: profile.occupation,
      bio: profile.bio,
      areas: profile.areas.join(', '),
      budgetMin: String(profile.budgetMin),
      budgetMax: String(profile.budgetMax),
      moveInDate: profile.moveInDate.slice(0, 10),
    },
  });

  const city = useWatch({ control, name: 'city' });

  const onSubmit = handleSubmit(async (v) => {
    // Quick checks here; the server checks the same things again
    if (!v.city) return setError('city', { message: 'Pick your city from the list' });
    const dateProblem = checkUpcoming(v.moveInDate);
    if (dateProblem) return setError('moveInDate', { message: dateProblem });
    if (findContactInfo(v.bio)) return setError('bio', { message: CONTACT_INFO_MESSAGE });
    try {
      await update.mutateAsync({
        city: v.city,
        occupation: v.occupation,
        bio: v.bio,
        areas: v.areas
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        budgetMin: Number(v.budgetMin),
        budgetMax: Number(v.budgetMax),
        moveInDate: v.moveInDate,
      });
      onDone();
    } catch (err) {
      // Show the server's field errors under the right inputs
      if (err instanceof ApiRequestError && err.details) {
        for (const [field, msgs] of Object.entries(err.details)) {
          setError(field as keyof EditValues, { message: msgs[0] });
        }
      } else setError('root', { message: 'Could not save. Try again.' });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {errors.root && (
        <p role="alert" className="text-sm font-semibold text-tomato-deep">
          {errors.root.message}
        </p>
      )}
      <CityPicker value={city} onChange={(c) => setValue('city', c)} error={errors.city?.message} />
      <Field
        label="What do you do?"
        error={errors.occupation?.message}
        {...register('occupation')}
      />
      <div>
        <label htmlFor="bio" className="mb-1.5 block text-sm font-semibold">
          About you
        </label>
        <textarea
          id="bio"
          rows={3}
          className="w-full rounded-xl border-2 border-ink bg-white px-4 py-3"
          {...register('bio')}
        />
        {errors.bio && <p className="mt-1.5 text-sm text-tomato-deep">{errors.bio.message}</p>}
      </div>
      <Field
        label="Areas"
        hint="Separate with commas"
        error={errors.areas?.message}
        {...register('areas')}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Budget from (₹)"
          type="number"
          error={errors.budgetMin?.message}
          {...register('budgetMin')}
        />
        <Field
          label="Budget up to (₹)"
          type="number"
          error={errors.budgetMax?.message}
          {...register('budgetMax')}
        />
      </div>
      <Field
        label="Move-in date"
        type="date"
        {...dateLimits()}
        error={errors.moveInDate?.message}
        {...register('moveInDate')}
      />
      <div className="flex gap-2 pt-1">
        <button disabled={isSubmitting} className={buttonClasses('primary', 'flex-1')}>
          {isSubmitting ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" onClick={onDone} className={buttonClasses('outline')}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function AccountSettings() {
  const logout = useLogout();
  const hasPassword = useAuthStore((s) => s.user?.hasPassword ?? true);
  const [open, setOpen] = useState<'password' | 'delete' | null>(null);

  return (
    <section className="rounded-[24px] border-2 border-ink bg-white p-6">
      <h2 className="font-display text-2xl">Account</h2>
      <ul className="mt-4 divide-y divide-ink/15 text-[15px]">
        <li>
          <button
            onClick={() => setOpen(open === 'password' ? null : 'password')}
            className="w-full py-3 text-left font-semibold hover:underline"
            aria-expanded={open === 'password'}
          >
            {hasPassword ? 'Change password' : 'Set a password'}
          </button>
          {open === 'password' && <ChangePasswordForm hasPassword={hasPassword} />}
        </li>
        <li>
          {/* The landing page stays reachable after login, like most apps' "About" link */}
          <Link to="/" className="block w-full py-3 font-semibold hover:underline">
            About FlatFit
          </Link>
        </li>
        <li>
          <button
            onClick={() => logout.mutate()}
            disabled={logout.isPending}
            className="w-full py-3 text-left font-semibold hover:underline"
          >
            {logout.isPending ? 'Logging out…' : 'Log out'}
          </button>
        </li>
        <li>
          <button
            onClick={() => setOpen(open === 'delete' ? null : 'delete')}
            className="w-full py-3 text-left font-semibold text-tomato-deep hover:underline"
            aria-expanded={open === 'delete'}
          >
            Delete my account
          </button>
          {open === 'delete' && <DeleteAccountForm hasPassword={hasPassword} />}
        </li>
      </ul>
    </section>
  );
}

/** Google-only accounts have no password yet, so they skip "current password". */
function ChangePasswordForm({ hasPassword }: { hasPassword: boolean }) {
  const navigate = useNavigate();
  const clear = useAuthStore((s) => s.clearSession);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<{ currentPassword: string; newPassword: string }>();

  const onSubmit = handleSubmit(async (values) => {
    try {
      await api('/auth/password', {
        method: 'PATCH',
        body: hasPassword ? values : { newPassword: values.newPassword },
      });
      // The server ended every session, so log in again with the new password
      navigate('/login', { replace: true });
      clear();
    } catch (err) {
      if (err instanceof ApiRequestError && err.details?.newPassword) {
        setError('newPassword', { message: err.details.newPassword[0] });
      } else
        setError('currentPassword', { message: err instanceof Error ? err.message : 'Try again' });
    }
  });

  return (
    <form onSubmit={onSubmit} className="space-y-3 pb-4" noValidate>
      {hasPassword ? (
        <Field
          label="Current password"
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
      ) : (
        <p className="text-sm text-ink-soft">
          You sign in with Google. Set a password too if you'd like to log in with your email.
        </p>
      )}
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        hint="At least 8 characters, with one number"
        error={errors.newPassword?.message}
        {...register('newPassword')}
      />
      <button disabled={isSubmitting} className={buttonClasses('primary', 'px-5 py-2')}>
        {isSubmitting ? 'Saving…' : hasPassword ? 'Change password' : 'Set password'}
      </button>
    </form>
  );
}

function DeleteAccountForm({ hasPassword }: { hasPassword: boolean }) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const clear = useAuthStore((s) => s.clearSession);
  const [password, setPassword] = useState('');
  const del = useMutation({
    // Password accounts confirm with their password; Google-only accounts type DELETE
    mutationFn: () =>
      api('/auth/me', {
        method: 'DELETE',
        body: hasPassword ? { password } : { confirm: password },
      }),
    onSuccess: () => {
      navigate('/', { replace: true });
      clear();
      qc.clear();
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        del.mutate();
      }}
      className="space-y-3 pb-4"
    >
      <p className="text-sm">
        This permanently deletes your profile, listings, photos and matches.{' '}
        {hasPassword ? 'Enter your password to confirm.' : 'Type DELETE to confirm.'}
      </p>
      <Field
        id="delete-confirm"
        label={hasPassword ? 'Password' : 'Type DELETE'}
        type={hasPassword ? 'password' : 'text'}
        autoComplete={hasPassword ? 'current-password' : 'off'}
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        error={del.error?.message}
      />
      <button
        disabled={(hasPassword ? !password : password !== 'DELETE') || del.isPending}
        className="rounded-pill border-2 border-ink bg-tomato-deep px-5 py-2 font-semibold text-paper disabled:opacity-50"
      >
        {del.isPending ? 'Deleting…' : 'Delete my account'}
      </button>
    </form>
  );
}

/** Upload or remove your profile photo: upload to Cloudinary, then PATCH the URL. */
function ProfilePhotoButtons({ profile }: { profile: Profile }) {
  const update = useUpdateProfile();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onPick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const url = await uploadImage(file, 'avatar');
      await update.mutateAsync({ photoUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="pb-1 text-sm">
      <label className="cursor-pointer rounded-pill border-2 border-ink bg-white px-3 py-1.5 font-semibold hover:bg-paper has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-cobalt">
        {busy ? 'Uploading…' : profile.photoUrl ? 'Change photo' : 'Add a photo'}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          disabled={busy}
          onChange={(e) => void onPick(e.target.files?.[0])}
        />
      </label>
      {profile.photoUrl && !busy && (
        <button
          onClick={() => update.mutate({ photoUrl: null })}
          className="ml-2 font-semibold underline underline-offset-4"
        >
          Remove
        </button>
      )}
      {error && (
        <p role="alert" className="mt-2 font-semibold text-tomato-deep">
          {error}
        </p>
      )}
    </div>
  );
}

/**
 * Verification request: upload a photo of an ID, an admin reviews it.
 * The photo is deleted from our records once a decision is made.
 */
function GetVerified() {
  const { data: current, isPending } = useMyVerification();
  const request = useRequestVerification();
  const [docType, setDocType] = useState<DocType>('COLLEGE_ID');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isPending) return null;

  async function onPick(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const url = await uploadImage(file, 'verification');
      await request.mutateAsync({ docType, docPhotoUrl: url });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  if (current?.status === 'PENDING') {
    return (
      <section className="rounded-[24px] border-2 border-ink bg-butter/40 p-6">
        <h2 className="font-display text-2xl">Your ID is being checked</h2>
        <p className="mt-1 text-sm text-ink-soft">
          We usually review requests within a day. You'll get the verified badge as soon as it's
          approved.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-[24px] border-2 border-ink bg-white p-6">
      <h2 className="font-display text-2xl">Get the verified badge</h2>
      <p className="mt-1 text-sm text-ink-soft">
        Verified people get more matches. Upload a photo of an ID with your name and face. Cover any
        ID number: we never need it, and the photo is deleted after review.
      </p>
      {current?.status === 'REJECTED' && (
        <p className="mt-3 rounded-xl border-2 border-tomato bg-tomato/10 px-3 py-2 text-sm">
          Your last request wasn't approved{current.note ? `: ${current.note}` : '.'} You can try
          again.
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-end gap-3">
        <label className="text-sm font-semibold">
          Document
          <select
            value={docType}
            onChange={(e) => setDocType(e.target.value as DocType)}
            className="mt-1 block rounded-xl border-2 border-ink bg-white px-3 py-2 font-normal"
          >
            {DOC_TYPES.map((d) => (
              <option key={d.value} value={d.value}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        <label
          className={buttonClasses(
            'primary',
            `cursor-pointer px-5 py-2 ${busy ? 'opacity-60' : ''}`,
          )}
        >
          {busy ? 'Uploading…' : 'Upload a photo of it'}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            disabled={busy}
            onChange={(e) => void onPick(e.target.files?.[0])}
          />
        </label>
      </div>
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-tomato-deep">
          {error}
        </p>
      )}
    </section>
  );
}

function BlockedPeople() {
  const { data: blocked } = useBlocked();
  const unblock = useUnblock();
  if (!blocked?.length) return null;
  return (
    <section className="rounded-[24px] border-2 border-ink bg-white p-6">
      <h2 className="font-display text-2xl">Blocked people</h2>
      <p className="mt-1 text-sm text-ink-soft">They can't see you, like you or message you.</p>
      <ul className="mt-4 divide-y divide-ink/15">
        {blocked.map((b) => (
          <li key={b.userId} className="flex items-center gap-3 py-3">
            <Avatar name={b.name} color={colorFor(b.userId)} size={36} photoUrl={b.photoUrl} />
            <span className="flex-1 font-semibold">{b.name}</span>
            <button
              onClick={() => unblock.mutate(b.userId)}
              disabled={unblock.isPending}
              className={buttonClasses('outline', 'px-4 py-1.5 text-sm')}
            >
              Unblock
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

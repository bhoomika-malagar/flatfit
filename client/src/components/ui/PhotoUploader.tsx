import { useRef, useState } from 'react';
import { cld, uploadImage } from '@/lib/upload';

/**
 * Room photos: add up to `max`, remove, and choose the cover (the first one).
 * Uploads start as soon as files are picked; the form saves only the URLs.
 */
export function PhotoUploader({
  photos,
  onChange,
  max = 6,
}: {
  photos: string[];
  onChange: (photos: string[]) => void;
  max?: number;
}) {
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const room = max - photos.length - uploading;

  async function onPick(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const picked = Array.from(files).slice(0, Math.max(0, room));
    if (files.length > picked.length) setError(`You can add ${max} photos in total`);

    setUploading((n) => n + picked.length);
    // Upload in parallel; keep whatever succeeds, report what didn't
    const results = await Promise.allSettled(picked.map((f) => uploadImage(f, 'listing')));
    setUploading((n) => n - picked.length);

    const urls = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []));
    const failed = results.find((r): r is PromiseRejectedResult => r.status === 'rejected');
    if (failed) setError(failed.reason instanceof Error ? failed.reason.message : 'Upload failed');
    if (urls.length) onChange([...photos, ...urls]);
    if (input.current) input.current.value = ''; // allow picking the same file again
  }

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {photos.map((url, i) => (
          <li key={url} className="relative overflow-hidden rounded-xl border-2 border-ink">
            <img
              src={cld(url, 400, 300)}
              alt={`Room photo ${i + 1}`}
              className="aspect-[4/3] w-full object-cover"
            />
            {i === 0 && (
              <span className="absolute top-2 left-2 rounded-md border-2 border-ink bg-butter px-2 py-0.5 text-xs font-bold">
                Cover
              </span>
            )}
            <div className="absolute right-2 bottom-2 flex gap-1">
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => onChange([url, ...photos.filter((p) => p !== url)])}
                  className="rounded-pill border-2 border-ink bg-white px-2 py-0.5 text-xs font-semibold"
                >
                  Make cover
                </button>
              )}
              <button
                type="button"
                onClick={() => onChange(photos.filter((p) => p !== url))}
                className="rounded-pill border-2 border-ink bg-white px-2 py-0.5 text-xs font-semibold"
                aria-label={`Remove photo ${i + 1}`}
              >
                Remove
              </button>
            </div>
          </li>
        ))}

        {Array.from({ length: uploading }, (_, i) => (
          <li
            key={`uploading-${i}`}
            className="grid aspect-[4/3] animate-pulse place-items-center rounded-xl border-2 border-dashed border-ink/40 text-sm text-ink-soft"
          >
            Uploading…
          </li>
        ))}

        {room > 0 && (
          <li>
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="grid aspect-[4/3] w-full place-items-center rounded-xl border-[3px] border-dashed border-ink/40 text-sm font-semibold hover:bg-paper"
            >
              <span>
                <span className="block text-2xl" aria-hidden="true">
                  +
                </span>
                Add photos
              </span>
            </button>
          </li>
        )}
      </ul>

      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => void onPick(e.target.files)}
      />
      <p className="mt-2 text-sm text-ink-soft">
        Up to {max} photos, JPG, PNG or WebP, under 5 MB each. The first one is the cover.
      </p>
      {error && (
        <p role="alert" className="mt-2 text-sm font-semibold text-tomato-deep">
          {error}
        </p>
      )}
    </div>
  );
}

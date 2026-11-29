import { useEffect, useState } from 'react';
import { Circle, MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

/**
 * Maps use Leaflet + OpenStreetMap: free, open, no API key or card needed.
 * (Google Maps needs billing set up, which is overkill for this project.)
 */
export type LatLng = { lat: number; lng: number };

const INDIA: LatLng = { lat: 22.5, lng: 79 };
const TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

/** A pin drawn in our own style (Leaflet's default marker needs image files bundlers often lose). */
const pin = L.divIcon({
  className: '',
  html: `<svg width="34" height="44" viewBox="0 0 34 44" aria-hidden="true">
    <path d="M17 42s15-15.6 15-26A15 15 0 0 0 2 16c0 10.4 15 26 15 26Z" fill="#e4472b" stroke="#22201c" stroke-width="2.5"/>
    <circle cx="17" cy="16" r="5.5" fill="#f1ece1" stroke="#22201c" stroke-width="2"/></svg>`,
  iconSize: [34, 44],
  iconAnchor: [17, 42],
});

/** Moves the map when `center` changes (react-leaflet only uses `center` on first render). */
function Recenter({ center, zoom }: { center: LatLng; zoom: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom);
  }, [map, center, zoom]);
  return null;
}

function ClickToPlace({ onPick }: { onPick: (p: LatLng) => void }) {
  useMapEvents({ click: (e) => onPick({ lat: e.latlng.lat, lng: e.latlng.lng }) });
  return null;
}

/** Looks up a city's centre once, so the map opens in the right place. */
async function geocodeCity(city: string): Promise<LatLng | null> {
  try {
    const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=${encodeURIComponent(city)}`;
    const res = await fetch(url, { headers: { 'Accept-Language': 'en' } });
    const [hit] = (await res.json()) as { lat: string; lon: string }[];
    return hit ? { lat: Number(hit.lat), lng: Number(hit.lon) } : null;
  } catch {
    return null;
  }
}

const round6 = (n: number) => Math.round(n * 1e6) / 1e6;

/** For the room form: tap the map, drag the pin, or use your current location. */
export function LocationPicker({
  value,
  onChange,
  city,
}: {
  value: LatLng | null;
  onChange: (p: LatLng | null) => void;
  city: string;
}) {
  const [view, setView] = useState<{ center: LatLng; zoom: number }>(
    value ? { center: value, zoom: 16 } : { center: INDIA, zoom: 5 },
  );
  const [locating, setLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  // No pin yet: open the map on the city
  useEffect(() => {
    if (value || !city) return;
    let cancelled = false;
    void geocodeCity(city).then((c) => {
      if (c && !cancelled) setView({ center: c, zoom: 13 });
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only when the city changes
  }, [city]);

  function place(p: LatLng) {
    onChange({ lat: round6(p.lat), lng: round6(p.lng) });
  }

  function useMyLocation() {
    if (!navigator.geolocation) {
      setGeoError("Your browser can't share its location. Tap the map instead.");
      return;
    }
    setLocating(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        place(p);
        setView({ center: p, zoom: 17 });
        setLocating(false);
      },
      () => {
        setGeoError('Location permission was blocked. Tap the map to drop the pin instead.');
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={useMyLocation}
          disabled={locating}
          className="rounded-pill border-2 border-ink bg-white px-4 py-1.5 text-sm font-semibold hover:bg-paper"
        >
          {locating ? 'Finding you…' : '📍 Use my current location'}
        </button>
        {value && (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="text-sm font-semibold underline underline-offset-4"
          >
            Remove pin
          </button>
        )}
        <span className="text-sm text-ink-soft">
          {value ? 'Drag the pin to adjust it.' : 'Or tap the map where the building is.'}
        </span>
      </div>
      <div className="h-72 overflow-hidden rounded-xl border-2 border-ink">
        <MapContainer
          center={view.center}
          zoom={view.zoom}
          className="size-full"
          scrollWheelZoom={false}
        >
          <TileLayer url={TILES} attribution={ATTRIBUTION} />
          <Recenter center={view.center} zoom={view.zoom} />
          <ClickToPlace onPick={place} />
          {value && (
            <Marker
              position={value}
              icon={pin}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const { lat, lng } = (e.target as L.Marker).getLatLng();
                  place({ lat, lng });
                },
              }}
            />
          )}
        </MapContainer>
      </div>
      {geoError && (
        <p role="alert" className="mt-2 text-sm font-semibold text-tomato-deep">
          {geoError}
        </p>
      )}
      <p className="mt-2 text-sm text-ink-soft">
        Only people you match with see the exact pin and address. Everyone else sees the
        neighbourhood.
      </p>
    </div>
  );
}

/** For the room page: an exact pin, or a ~1 km circle when the viewer isn't matched yet. */
export function LocationView({ point, exact }: { point: LatLng; exact: boolean }) {
  return (
    <div className="h-64 overflow-hidden rounded-[20px] border-2 border-ink">
      <MapContainer
        center={point}
        zoom={exact ? 16 : 14}
        className="size-full"
        scrollWheelZoom={false}
      >
        <TileLayer url={TILES} attribution={ATTRIBUTION} />
        {exact ? (
          <Marker position={point} icon={pin} />
        ) : (
          <Circle
            center={point}
            radius={900}
            pathOptions={{ color: '#e4472b', weight: 2, fillColor: '#e4472b', fillOpacity: 0.15 }}
          />
        )}
      </MapContainer>
    </div>
  );
}

'use client';

import { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet';
import type { Place } from './LocationsExplorer';

type Indexed = Place & { i: number };

// OpenStreetMap: açık kaynak, anahtar gerektirmez. Koyu görünüm CSS filtresiyle (globals.css).
const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
const ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';

function pinIcon(n: number, active: boolean) {
  return L.divIcon({
    className: '',
    html: `<div class="film-pin${active ? ' film-pin--active' : ''}"><span>${n}</span></div>`,
    iconSize: [28, 28],
    iconAnchor: [14, 28],
    popupAnchor: [0, -26],
  });
}

/** Tüm pinleri kadraja alır; liste değişince (ülke filtresi) yeniden kadrajlar. */
function FitBounds({ places }: { places: Indexed[] }) {
  const map = useMap();
  const key = places.map((p) => p.i).join(',');
  useEffect(() => {
    if (!places.length) return;
    if (places.length === 1) {
      map.setView([places[0].lat, places[0].lng], 10);
      return;
    }
    map.fitBounds(L.latLngBounds(places.map((p) => [p.lat, p.lng] as [number, number])), {
      padding: [40, 40],
      maxZoom: 11,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, key]);
  return null;
}

function FlyTo({ place, markers }: { place: Indexed | undefined; markers: React.RefObject<Map<number, L.Marker>> }) {
  const map = useMap();
  useEffect(() => {
    if (!place) return;
    map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 11), { duration: 0.8 });
    const m = markers.current?.get(place.i);
    if (m) setTimeout(() => m.openPopup(), 850);
  }, [map, place, markers]);
  return null;
}

export default function LocationsMap({
  places,
  active,
  onSelect,
}: {
  places: Indexed[];
  active: number | null;
  onSelect: (i: number) => void;
}) {
  const markers = useRef(new Map<number, L.Marker>());
  const icons = useMemo(
    () => new Map(places.map((p) => [p.i, pinIcon(p.i + 1, p.i === active)])),
    [places, active]
  );
  const activePlace = places.find((p) => p.i === active);
  const center: [number, number] = places.length ? [places[0].lat, places[0].lng] : [20, 0];

  return (
    <MapContainer center={center} zoom={3} minZoom={2} scrollWheelZoom={false} worldCopyJump className="h-full w-full">
      <TileLayer url={TILES} attribution={ATTRIBUTION} maxZoom={19} className="film-tiles" />
      <FitBounds places={places} />
      <FlyTo place={activePlace} markers={markers} />
      {places.map((p) => (
        <Marker
          key={p.i}
          position={[p.lat, p.lng]}
          icon={icons.get(p.i)}
          zIndexOffset={p.i === active ? 1000 : 0}
          ref={(m) => {
            if (m) markers.current.set(p.i, m);
            else markers.current.delete(p.i);
          }}
          eventHandlers={{ click: () => onSelect(p.i) }}
        >
          <Popup>
            <strong className="block">{p.name}</strong>
            {p.scene && <span className="mt-1 block text-[#9a96a8]">{p.scene}</span>}
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}

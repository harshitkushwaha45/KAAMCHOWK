import L from 'leaflet';
import { useEffect } from 'react';
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet';
import { getActiveTileConfig } from '../services/mapService';
import { buildTelLink, buildWhatsAppLink } from '../utils/contactLinks';

// Clean custom SVG divIcons so Vite production builds never suffer from broken Leaflet default marker PNG paths
const centerPinIcon = L.divIcon({
  className: 'kc-center-pin',
  html: `<div style="width:20px;height:20px;border-radius:9999px;background:#0F172A;border:3px solid #FFFFFF;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

const workerPinIcon = L.divIcon({
  className: 'kc-worker-pin',
  html: `<div style="width:26px;height:26px;border-radius:9999px 9999px 9999px 0;transform:rotate(-45deg);background:#EA580C;border:2.5px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.3);display:flex;align-items:center;justify-content:center;"><div style="width:7px;height:7px;border-radius:9999px;background:#FFFFFF;"></div></div>`,
  iconSize: [26, 26],
  iconAnchor: [13, 26],
  popupAnchor: [0, -24],
});

function MapRecenter({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] && center[1]) {
      map.setView(center, map.getZoom(), { animate: true });
    }
  }, [center, map]);
  return null;
}

function MapClickHandler({ onSelectLocation }) {
  useMapEvents({
    click(e) {
      if (onSelectLocation) {
        onSelectLocation({
          lat: Number(e.latlng.lat.toFixed(6)),
          lng: Number(e.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
}

export function LocationMap({
  center = [22.7533, 75.8937], // [lat, lng]
  radiusKm = 5,
  workers = [],
  onSelectLocation = null,
  heightClass = 'h-72 md:h-96',
  zoom = 13,
}) {
  const tileConfig = getActiveTileConfig();

  return (
    <div className={`relative overflow-hidden rounded-2xl border border-slate-200 ${heightClass}`}>
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} className="h-full w-full">
        <TileLayer attribution={tileConfig.attribution} url={tileConfig.tileUrl} />
        <MapRecenter center={center} />
        {onSelectLocation && <MapClickHandler onSelectLocation={onSelectLocation} />}

        {/* Search center & radius */}
        <Marker position={center} icon={centerPinIcon}>
          <Popup>
            <div className="text-xs font-semibold text-slate-900">
              {onSelectLocation ? 'Selected Location (Click map to move)' : 'Your Search Center'}
            </div>
          </Popup>
        </Marker>

        {radiusKm > 0 && (
          <Circle
            center={center}
            radius={radiusKm * 1000}
            pathOptions={{
              color: '#EA580C',
              fillColor: '#EA580C',
              fillOpacity: 0.08,
              weight: 1.5,
              dashArray: '4 4',
            }}
          />
        )}

        {/* Approximate worker pins */}
        {workers.map((w) => {
          const coords = w.approximateLocation?.coordinates;
          if (!coords || coords.length !== 2) return null;
          const pos = [coords[1], coords[0]];
          const primarySkill = w.skills?.[0]?.categoryName || 'Professional';
          return (
            <Marker key={w.id} position={pos} icon={workerPinIcon}>
              <Popup>
                <div className="min-w-[170px] space-y-1.5 text-xs">
                  <div className="font-bold text-slate-900">
                    {w.name || `${primarySkill} (${w.locality})`}
                  </div>
                  <div className="text-slate-600">
                    {primarySkill} • {w.locality}
                    {w.distanceKm !== null ? ` (${w.distanceKm} km)` : ''}
                  </div>
                  {w.phone && (
                    <div className="flex gap-1.5 pt-1">
                      <a
                        href={buildTelLink(w.phone)}
                        className="rounded bg-brand-navy px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        Call
                      </a>
                      <a
                        href={buildWhatsAppLink({
                          whatsappNumber: w.whatsappNumber,
                          phone: w.phone,
                          serviceName: primarySkill,
                          locality: w.locality,
                        })}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white"
                      >
                        WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}

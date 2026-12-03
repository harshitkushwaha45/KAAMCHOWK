import { BRAND_CONFIG } from '../config/brand';

/**
 * Modular Map Service Abstraction.
 * Currently uses OpenStreetMap + Leaflet (zero API key cost, reliable for Tier-2/3 India).
 * Designed so Google Maps or Mapbox tiles/providers can be switched centrally via VITE_MAP_PROVIDER.
 */
export const MAP_PROVIDERS = {
  osm: {
    name: 'OpenStreetMap',
    tileUrl: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '&copy; OpenStreetMap contributors',
  },
  mapbox: {
    name: 'Mapbox',
    tileUrl: `https://api.mapbox.com/styles/v1/mapbox/streets-v12/tiles/{z}/{x}/{y}?access_token=${
      import.meta.env.VITE_MAPBOX_ACCESS_TOKEN || ''
    }`,
    attribution: '&copy; Mapbox &copy; OpenStreetMap',
  },
};

export function getActiveTileConfig() {
  const providerKey = BRAND_CONFIG.mapProvider;
  if (providerKey === 'mapbox' && import.meta.env.VITE_MAPBOX_ACCESS_TOKEN) {
    return MAP_PROVIDERS.mapbox;
  }
  return MAP_PROVIDERS.osm;
}

export function getBrowserGeolocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('GPS geolocation is not supported by your browser.'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        resolve({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracyMeters: pos.coords.accuracy,
        });
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          reject(new Error('Location permission was denied. Please enter your city or PIN code manually.'));
        } else {
          reject(new Error('Unable to detect GPS location right now. Please select your area manually.'));
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  });
}

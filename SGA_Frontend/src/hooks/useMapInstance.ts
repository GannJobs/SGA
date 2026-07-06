
'use client';

import { useEffect, useRef, useState } from 'react';
import { Map } from 'leaflet';

export function useMapInstance(containerId: string) {
  const [map, setMap] = useState<Map | null>(null);
  const initializedRef = useRef(false);

  useEffect(() => {
    if (initializedRef.current) return;

    const initializeMap = async () => {
      const L = await import('leaflet');

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });

      const container = document.getElementById(containerId);
      if (!container) return;

      const mapInstance = L.map(containerId, {
        center: [-12.9714, -38.5014],
        zoom: 13,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapInstance);

      setMap(mapInstance);
      initializedRef.current = true;
    };

    initializeMap();

    return () => {
      if (map) {
        map.remove();
        setMap(null);
        initializedRef.current = false;
      }
    };
  }, [containerId]);

  return map;
}
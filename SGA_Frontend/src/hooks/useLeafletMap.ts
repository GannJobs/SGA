
'use client';

import { useEffect, useRef, useState } from 'react';

export function useLeafletMap(containerId: string, center: [number, number], zoom: number = 13) {
  const [map, setMap] = useState<any>(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const initializedRef = useRef(false);

  useEffect(() => {

    if (initializedRef.current) return;

    const initializeMap = async () => {
      try {

        const L = await import('leaflet');

        delete (L.Icon.Default.prototype as any)._getIconUrl;
        L.Icon.Default.mergeOptions({
          iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
          iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
          shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
        });

        await new Promise(resolve => setTimeout(resolve, 100));

        const container = document.getElementById(containerId);
        if (!container) {
          console.warn('Map container not found, retrying...');
          setTimeout(initializeMap, 500);
          return;
        }

        if ((container as any)._leaflet_id) {
          return;
        }

        const mapInstance = L.map(containerId, {
          center: center,
          zoom: zoom,
          zoomControl: true,
        });

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        }).addTo(mapInstance);

        setMap(mapInstance);
        setIsLoaded(true);
        initializedRef.current = true;

      } catch (error) {
        console.error('Error initializing map:', error);
      }
    };

    initializeMap();

    return () => {
      if (map && initializedRef.current) {
        map.remove();
        setMap(null);
        setIsLoaded(false);
        initializedRef.current = false;
      }
    };
  }, [containerId]);

  return { map, isLoaded };
}
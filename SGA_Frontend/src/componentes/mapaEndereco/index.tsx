
"use client";

import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

interface MapComponentProps {
  coordenadas: { lat: number; lng: number };
  onMapClick: (lat: number, lng: number) => void;
}

function MapComponentInternal({ coordenadas, onMapClick }: MapComponentProps) {
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mapContainerRef.current || typeof window === 'undefined') return;

    if (mapContainerRef.current) {
      mapContainerRef.current.innerHTML = '';
    }

    import('leaflet').then((L) => {

      delete (L.Icon.Default.prototype as any)._getIconUrl;
      L.Icon.Default.mergeOptions({
        iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
        iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
      });

      if (mapContainerRef.current && !(mapContainerRef.current as any)._leaflet_id) {

        mapRef.current = L.map(mapContainerRef.current).setView(
          [coordenadas.lat, coordenadas.lng],
          13
        );

        L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '© OpenStreetMap contributors'
        }).addTo(mapRef.current);

        markerRef.current = L.marker([coordenadas.lat, coordenadas.lng])
          .addTo(mapRef.current)
          .bindPopup(`Localização selecionada<br>Lat: ${coordenadas.lat.toFixed(6)}, Lng: ${coordenadas.lng.toFixed(6)}`)
          .openPopup();

        mapRef.current.on('click', (e: any) => {
          const { lat, lng } = e.latlng;

          if (markerRef.current) {
            markerRef.current.setLatLng([lat, lng]);
            markerRef.current.setPopupContent(`Localização selecionada<br>Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`);
          } else {
            markerRef.current = L.marker([lat, lng])
              .addTo(mapRef.current!)
              .bindPopup(`Localização selecionada<br>Lat: ${lat.toFixed(6)}, Lng: ${lng.toFixed(6)}`)
              .openPopup();
          }

          onMapClick(lat, lng);
        });
      }
    });

    return () => {
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (mapRef.current && markerRef.current) {
      mapRef.current.setView([coordenadas.lat, coordenadas.lng]);
      markerRef.current.setLatLng([coordenadas.lat, coordenadas.lng]);
      markerRef.current.setPopupContent(`Localização selecionada<br>Lat: ${coordenadas.lat.toFixed(6)}, Lng: ${coordenadas.lng.toFixed(6)}`);
    }
  }, [coordenadas]);

  return (
    <div className="space-y-2">
      <div className="bg-blue-50 p-3 rounded border border-blue-200">
        <strong>Coordenadas Geográficas (SIRGAS 2000):</strong> Lat: {coordenadas.lat.toFixed(6)}, Lng: {coordenadas.lng.toFixed(6)}
      </div>
      <div
        ref={mapContainerRef}
        className="h-full w-full"
        style={{ zIndex: 1, minHeight: '300px' }}
      />
    </div>
  );
}

export default function MapComponent({ coordenadas, onMapClick }: MapComponentProps) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  if (!isClient) {
    return (
      <div className="h-full w-full bg-gray-200 flex items-center justify-center" style={{ minHeight: '300px' }}>
        <div className="text-gray-500">Carregando mapa...</div>
      </div>
    );
  }

  return <MapComponentInternal coordenadas={coordenadas} onMapClick={onMapClick} />;
}
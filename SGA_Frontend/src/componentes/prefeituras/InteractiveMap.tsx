import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';

delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.7.1/dist/images/marker-shadow.png',
});

const getIcon = (type: any) => {
  const html = `<div style="background-color: ${type === 'denuncia' ? '#ef4444' : '#3b82f6'}; width: 1.5rem; height: 1.5rem; border-radius: 50%; display: flex; justify-content: center; align-items: center; color: white; font-weight: bold; border: 2px solid white; box-shadow: 0 0 5px rgba(0,0,0,0.5);">${type === 'denuncia' ? 'D' : 'F'}</div>`;
  return L.divIcon({
    html: html,
    className: 'custom-leaflet-icon'
  });
};

type MarkerData = {
  id: string | number;
  latitude: number;
  longitude: number;
  protocolo?: string;
  numero_auto?: string;
  endereco?: string;
  tipo_denuncia?: string;
  [key: string]: any;
};

interface InteractiveMapProps {
  center: [number, number];
  zoom?: number;
  denuncias?: MarkerData[];
  fiscalizacoes?: MarkerData[];
  licencas?: any[];
}

export default function InteractiveMap({
  center,
  zoom = 13,
  denuncias = [],
  fiscalizacoes = [],
  licencas = [],
}: InteractiveMapProps) {
  if (!center || !center[0] || !center[1]) {
    return <div className="h-full w-full flex items-center justify-center bg-gray-100 text-gray-500">Selecione uma prefeitura para ver o mapa.</div>;
  }

  const markers = [
    ...denuncias.filter(d => d.latitude && d.longitude).map(d => ({ ...d, type: 'denuncia' })),
    ...fiscalizacoes.filter(f => f.latitude && f.longitude).map(f => ({ ...f, type: 'fiscalizacao' })),
  ];

  return (
    <MapContainer center={center} zoom={zoom} scrollWheelZoom={true} style={{ height: '100%', width: '100%', borderRadius: '0.5rem' }}>
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      {markers.map(marker => (
        <Marker key={`${marker.type}-${marker.id}`} position={[marker.latitude, marker.longitude]} icon={getIcon(marker.type)}>
          <Popup>
            <div className="text-sm">
              <strong className="capitalize">{marker.type}</strong>
              <p>{marker.protocolo || marker.numero_auto}</p>
              <p>{marker.endereco}</p>
              {marker.tipo_denuncia && <p>Tipo: {marker.tipo_denuncia.replace(/_/g, ' ')}</p>}
            </div>
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
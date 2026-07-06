'use client';

import { useEffect, useRef } from 'react';
import { useLeafletMap } from '@/hooks/useLeafletMap';

interface Coordenadas {
  latitude?: number;
  longitude?: number;
  lat?: string;
  long?: string;
}

interface Solicitacao {
  id: number;
  tipo: number;
  status: string;
  paga: boolean;
  created_at: string;
  coordenadas: Coordenadas;
}

interface MapComponentProps {
  solicitacoesFiltradas: Solicitacao[];
  centroMapa: [number, number];
  solicitacaoSelecionada: Solicitacao | null;
  onSelecionarSolicitacao: (solicitacao: Solicitacao) => void;
}

const TIPOS_SOLICITACAO = [
  { id: 1, nome: "Licenciamento Ambiental", cor: "#10b981" }
];

const STATUS_CORES: Record<string, string> = {
  'Em Análise': '#f59e0b',
  'Deferido': '#10b981',
  'Indeferido': '#ef4444',
  'Aguardando Pagamento': '#ea6a14'
};

const MAP_CONTAINER_ID = 'leaflet-map-container';

const distribuirCoordenadas = (coordenadas: [number, number], index: number, total: number): [number, number] => {

  if (!coordenadas || coordenadas[0] === 0 || coordenadas[1] === 0) {
    return [-12.9714, -38.5014];
  }

  if (total <= 1) {
    return coordenadas;
  }

  const raio = 0.01;
  const angulo = (index * 2 * Math.PI) / total;
  const offsetLat = Math.cos(angulo) * raio;
  const offsetLng = Math.sin(angulo) * raio;

  return [
    coordenadas[0] + offsetLat,
    coordenadas[1] + offsetLng
  ];
};

export default function MapComponent({
  solicitacoesFiltradas,
  centroMapa,
  onSelecionarSolicitacao
}: MapComponentProps) {
  const markersRef = useRef<any[]>([]);
  const { map, isLoaded } = useLeafletMap(MAP_CONTAINER_ID, centroMapa, 13);

  const getCoordenadasNormalizadas = (coordenadas: Coordenadas): [number, number] | null => {
    let lat: number | null = null;
    let lng: number | null = null;

    if (coordenadas.latitude && coordenadas.longitude) {
      lat = coordenadas.latitude;
      lng = coordenadas.longitude;
    } else if (coordenadas.lat && coordenadas.long) {
      lat = parseFloat(coordenadas.lat);
      lng = parseFloat(coordenadas.long);
    }

    if (lat === null || lng === null || isNaN(lat) || isNaN(lng)) {
      return null;
    }

    return [lat, lng];
  };

  useEffect(() => {
    if (!map || !isLoaded) return;

    const updateMarkers = async () => {
      const L = await import('leaflet');

      markersRef.current.forEach(marker => {
        map.removeLayer(marker);
      });
      markersRef.current = [];

      const coordenadasValidas = solicitacoesFiltradas
        .map(s => getCoordenadasNormalizadas(s.coordenadas))
        .filter(Boolean);

      solicitacoesFiltradas.forEach((solicitacao, index) => {
        let coordenadas = getCoordenadasNormalizadas(solicitacao.coordenadas);
        const tipo = TIPOS_SOLICITACAO.find(t => t.id === solicitacao.tipo);

        if (!coordenadas) {
          coordenadas = [-12.9714, -38.5014];
        }

        const coordenadasDistribuidas = distribuirCoordenadas(
          coordenadas,
          index,
          solicitacoesFiltradas.length
        );

        const customIcon = L.divIcon({
          html: `
            <div style="
              background-color: ${tipo?.cor || '#6b7280'};
              width: 20px;
              height: 20px;
              border: 3px solid white;
              border-radius: 50%;
              box-shadow: 0 2px 6px rgba(0,0,0,0.3);
              cursor: pointer;
            "></div>
          `,
          className: 'custom-marker',
          iconSize: [20, 20],
          iconAnchor: [10, 10],
        });

        const badgeLabel = solicitacao.status || 'Em Análise';
        const badgeColorHex = STATUS_CORES[badgeLabel] || '#f59e0b';

        const marker = L.marker(coordenadasDistribuidas, { icon: customIcon })
          .addTo(map)
          .bindPopup(`
            <div style="padding: 12px; min-width: 220px; font-family: sans-serif;">
              <h3 style="font-weight: 600; margin: 0 0 8px 0; color: #1f2937;">${tipo?.nome}</h3>
              <div style="font-size: 14px; color: #4b5563;">
                <p style="margin: 4px 0;"><strong>ID:</strong> #${solicitacao.id}</p>
                <p style="margin: 4px 0;"><strong>Status:</strong>
                  <span style="
                    margin-left: 6px;
                    padding: 2px 8px;
                    border-radius: 12px;
                    font-size: 12px;
                    font-weight: 500;
                    background-color: ${badgeColorHex};
                    color: #ffffff;
                  ">
                    ${badgeLabel}
                  </span>
                </p>
                <p style="margin: 4px 0;"><strong>Data:</strong> ${new Date(solicitacao.created_at).toLocaleDateString('pt-BR')}</p>
                <p style="margin: 4px 0; font-size: 12px; color: #6b7280;">
                  <strong>Coordenadas Geográficas (SIRGAS 2000):</strong><br/>
                  ${coordenadasDistribuidas[0].toFixed(6)}, ${coordenadasDistribuidas[1].toFixed(6)}
                </p>
              </div>
            </div>
          `);

        marker.on('click', () => {
          onSelecionarSolicitacao(solicitacao);
        });

        markersRef.current.push(marker);
      });

      if (markersRef.current.length > 0) {
        const group = new L.FeatureGroup(markersRef.current);
        map.fitBounds(group.getBounds().pad(0.1));
      }
    };

    updateMarkers();
  }, [map, isLoaded, solicitacoesFiltradas, onSelecionarSolicitacao]);

  useEffect(() => {
    if (map && isLoaded) {
      map.setView(centroMapa, map.getZoom());
    }
  }, [map, isLoaded, centroMapa]);

  return (
    <>
      <div
        id={MAP_CONTAINER_ID}
        className="w-full h-full"
        style={{ minHeight: '400px' }}
      />

      <div className="absolute bottom-4 left-4 bg-white/90 backdrop-blur-sm rounded-lg p-3 shadow-lg border border-gray-200">
        <h4 className="text-sm font-semibold text-gray-900 mb-2">Legenda</h4>
        <div className="space-y-1">
          {TIPOS_SOLICITACAO.map(tipo => (
            <div key={tipo.id} className="flex items-center gap-2 text-xs">
              <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tipo.cor }} />
              <span className="text-gray-700">{tipo.nome}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute top-4 right-4 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-lg border border-gray-200">
        <p className="text-sm text-gray-600">
          🎯 {solicitacoesFiltradas.length} solicitações
        </p>
      </div>
    </>
  );
}
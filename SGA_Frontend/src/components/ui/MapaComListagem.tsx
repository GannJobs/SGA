'use client';

import { useState, useMemo, useEffect } from 'react';
import { Search, Filter } from 'lucide-react';
import dynamic from 'next/dynamic';

const MapComponent = dynamic(() => import('./MapComponent'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-gray-100">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-emerald-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Carregando mapa...</p>
      </div>
    </div>
  )
});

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

interface MapaComListagemProps {
  solicitacoes: Solicitacao[];
}

const TIPOS_SOLICITACAO = [
  { id: 1, nome: "Licenciamento Ambiental", cor: "#10b981" }
];

const STATUS_CORES = {
  'Em Análise': '#f59e0b',
  'Deferido': '#10b981',
  'Indeferido': '#ef4444',
  'Aguardando Pagamento': '#ea6a14'
};

export default function MapaComListagem({ solicitacoes }: MapaComListagemProps) {
  const [solicitacaoSelecionada, setSolicitacaoSelecionada] = useState<Solicitacao | null>(null);
  const [filtroTipo, setFiltroTipo] = useState<number | 'todos'>('todos');
  const [filtroStatus, setFiltroStatus] = useState<string | 'todos'>('todos');
  const [searchTerm, setSearchTerm] = useState('');

  const getStatusSolicitacao = (solicitacao: Solicitacao) => {
    if (solicitacao.status === "Em Análise") return 'Em Análise';
    if (solicitacao.status === "Deferido") return 'Deferidos';
    if (solicitacao.status === "Indeferido") return 'Indeferidos';
    if (solicitacao.status === "Aguardando Pagamento") return 'Aguardando Pagamento';
  };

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

  const solicitacoesFiltradas = useMemo(() => {
    return solicitacoes.filter(solicitacao => {
      if (filtroTipo !== 'todos' && solicitacao.tipo !== filtroTipo) return false;
      if (filtroStatus !== 'todos') {
        const status = getStatusSolicitacao(solicitacao);
        if (status !== filtroStatus) return false;
      }
      if (searchTerm) {
        const tipoNome = TIPOS_SOLICITACAO.find(t => t.id === solicitacao.tipo)?.nome || '';
        const searchLower = searchTerm.toLowerCase();
        return tipoNome.toLowerCase().includes(searchLower) || solicitacao.id.toString().includes(searchTerm);
      }
      return true;
    });
  }, [solicitacoes, filtroTipo, filtroStatus, searchTerm]);

  const centroMapa = useMemo((): [number, number] => {
    if (solicitacaoSelecionada) {
      const coordenadas = getCoordenadasNormalizadas(solicitacaoSelecionada.coordenadas);
      if (coordenadas) return coordenadas;
    }
    for (const solicitacao of solicitacoesFiltradas) {
      const coordenadas = getCoordenadasNormalizadas(solicitacao.coordenadas);
      if (coordenadas) return coordenadas;
    }
    return [-12.9714, -38.5014];
  }, [solicitacoesFiltradas, solicitacaoSelecionada]);

  useEffect(() => {
    setSolicitacaoSelecionada(null);
  }, [filtroTipo, filtroStatus, searchTerm]);

  return (
    <div className="bg-white rounded-xl shadow-lg">
      <div className="grid grid-cols-1 lg:grid-cols-3 h-[70vh] max-h-[70vh]">
        <div className="lg:col-span-1 border-r border-gray-200 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-gray-200 bg-white z-10">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">
              Solicitações no Mapa ({solicitacoesFiltradas.length})
            </h3>

            <div className="relative mb-3">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
              <input
                type="text"
                placeholder="Buscar por tipo ou ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500"
              />
            </div>

            <div className="flex gap-2">
              <select
                value={filtroTipo}
                onChange={(e) => setFiltroTipo(e.target.value === 'todos' ? 'todos' : Number(e.target.value))}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-[45%]"
              >
                <option value="todos">Todos os tipos</option>
                {TIPOS_SOLICITACAO.map(tipo => (
                  <option key={tipo.id} value={tipo.id}>{tipo.nome}</option>
                ))}
              </select>

              <select
                value={filtroStatus}
                onChange={(e) => setFiltroStatus(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-emerald-500 focus:border-emerald-500 w-[45%]"
              >
                <option value="todos">Todos status</option>
                <option value="Em Processamento">Em Processamento</option>
                <option value="Deferidos">Deferidos</option>
                <option value="Indeferidos">Indeferidos</option>
              </select>
            </div>

            {filtroTipo !== 'todos' && (
              <div className="mt-3 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  📍 Mostrando apenas: <strong>{TIPOS_SOLICITACAO.find(t => t.id === filtroTipo)?.nome}</strong>
                </p>
              </div>
            )}
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain pr-1">
            {solicitacoesFiltradas.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-32 text-gray-500">
                <Filter className="w-8 h-8 mb-2" />
                <p>Nenhuma solicitação encontrada</p>
              </div>
            ) : (
              <div className="space-y-2 p-2">
                {solicitacoesFiltradas.map(solicitacao => {
                  const tipo = TIPOS_SOLICITACAO.find(t => t.id === solicitacao.tipo);
                  const status = getStatusSolicitacao(solicitacao);
                  const coordenadas = getCoordenadasNormalizadas(solicitacao.coordenadas);
                  const isSelecionada = solicitacaoSelecionada?.id === solicitacao.id;

                  return (
                    <div
                      key={solicitacao.id}
                      onClick={() => setSolicitacaoSelecionada(solicitacao)}
                      className={`p-3 rounded-lg border-2 cursor-pointer transition-all ${isSelecionada ? 'border-emerald-500 bg-emerald-50' : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                        }`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: tipo?.cor }} />
                            <span className="text-sm font-medium text-gray-900">{tipo?.nome}</span>
                          </div>
                          <div className="flex items-center gap-4 text-xs text-gray-600">
                            <span>Código: {solicitacao.id}</span>
                            <span className="px-2 py-1 rounded-full text-xs font-medium"
                              style={{ backgroundColor: `${STATUS_CORES[status as keyof typeof STATUS_CORES]}20`, color: STATUS_CORES[status as keyof typeof STATUS_CORES] }}>
                              {status}
                            </span>
                          </div>
                          {coordenadas && (
                            <div className="mt-1 text-xs text-gray-500">
                              📍 {coordenadas[0].toFixed(4)}, {coordenadas[1].toFixed(4)}
                            </div>
                          )}
                          {!coordenadas && (
                            <div className="mt-1 text-xs text-yellow-600">⚠️ Sem coordenadas</div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-2 relative">
          <MapComponent
            solicitacoesFiltradas={solicitacoesFiltradas}
            centroMapa={centroMapa}
            solicitacaoSelecionada={solicitacaoSelecionada}
            onSelecionarSolicitacao={setSolicitacaoSelecionada}
          />
        </div>
      </div>
    </div>
  );
}
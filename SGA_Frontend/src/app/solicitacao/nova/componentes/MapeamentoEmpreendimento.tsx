"use client";

import { useState, useCallback } from "react";
import { HelpCircle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Map } from "lucide-react";
import { FaHillRockslide } from "react-icons/fa6";

const MAPAS = {
  GOOGLE_MAPS: 'google_maps',
  MAPABIOMAS: 'mapabiomas',
  SIGMINE: 'sigmine',
  QUEIMADAS: 'queimadas',
  GEOBAHIA: 'geobahia'
} as const;

interface Coordenadas {
  lat: string;
  lng: string;
}

interface MapeamentoEmpreendimentoProps {
  coordenadas: Coordenadas;
  onCoordenadasChange: (coordenadas: Coordenadas) => void;
  onFileChange: (files: File[] | FileList | null) => void;
  enderecoMapa?: string;
  carregandoCoordenadas?: boolean;
}

export function MapeamentoEmpreendimento({
  coordenadas,
  onCoordenadasChange,
  onFileChange,
  enderecoMapa,
  carregandoCoordenadas = false
}: MapeamentoEmpreendimentoProps) {
  const [mapaAtivo, setMapaAtivo] = useState<string>(MAPAS.GOOGLE_MAPS);
  const [iframeExpanded, setIframeExpanded] = useState<boolean>(false);

  const IconGeoBahia = () => (
    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
    </svg>
  );

  const IconQueimadas = () => (
    <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 18.657A8 8 0 016.343 7.343S7 9 9 10c0-2 .5-5 2.986-7C14 5 16.09 5.777 17.656 7.343A7.975 7.975 0 0120 13a7.975 7.975 0 01-2.343 5.657z" />
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.879 16.121A3 3 0 1012.015 11L11 14H9c0 .768.293 1.536.879 2.121z" />
    </svg>
  );

  const IconGoogleMaps = () => (
    <svg className="w-4 h-4 mr-2" fill="currentColor" viewBox="0 0 24 24">
      <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
    </svg>
  );

  const mapasConfig = {
    [MAPAS.GOOGLE_MAPS]: {
      url: coordenadas.lat && coordenadas.lng
        ? `https://www.google.com/maps?q=${coordenadas.lat},${coordenadas.lng}&hl=pt-BR&z=15&output=embed`
        : enderecoMapa
          ? `https://www.google.com/maps?q=${encodeURIComponent(enderecoMapa)}&hl=pt-BR&z=15&output=embed`
          : '',
      label: 'Google Maps',
      icon: IconGoogleMaps,
      cor: 'blue'
    },
    [MAPAS.GEOBAHIA]: {
      url: 'http://mapa.geobahia.ba.gov.br',
      label: 'GeoBahia',
      icon: IconGeoBahia,
      cor: 'green'
    },
    [MAPAS.SIGMINE]: {
      url: 'https://geo.anm.gov.br/portal/apps/webappviewer/index.html?id=6a8f5ccc4b6a4c2bba79759aa952d908',
      label: 'Sigmine',
      icon: FaHillRockslide,
      cor: 'blue'
    },
    [MAPAS.QUEIMADAS]: {
      url: 'https://terrabrasilis.dpi.inpe.br/queimadas/bdqueimadas',
      label: 'BDQueimadas',
      icon: IconQueimadas,
      cor: 'red'
    },
    [MAPAS.MAPABIOMAS]: {
      url: 'https://plataforma.brasil.mapbiomas.org/coverage',
      label: 'MapaBiomas',
      icon: FaHillRockslide,
      cor: 'blue'
    },
  };

  const baseUrl = mapasConfig[mapaAtivo as keyof typeof mapasConfig]?.url || '';

  const iframeSrc = mapaAtivo === MAPAS.GOOGLE_MAPS
    ? baseUrl
    : `${baseUrl}${baseUrl.includes('?') ? '&' : '?'}expanded=${iframeExpanded ? '1' : '0'}`;
  const iframeKey = `${mapaAtivo}_${iframeExpanded ? '1' : '0'}_${coordenadas.lat}_${coordenadas.lng}`;

  const handleCoordenadasChange = useCallback((field: 'lat' | 'lng', value: string) => {
    onCoordenadasChange({
      ...coordenadas,
      [field]: value
    });
  }, [coordenadas, onCoordenadasChange]);

  const handleFileChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    onFileChange(e.target.files);
  }, [onFileChange]);

  const linkGoogleMaps = coordenadas.lat && coordenadas.lng
    ? `https://www.google.com/maps?q=${coordenadas.lat},${coordenadas.lng}`
    : enderecoMapa
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(enderecoMapa)}`
      : "";

  return (
    <Card>
      <CardHeader>
        <div className="flex items-start justify-between w-full">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Map className="h-5 w-5" />
              Mapeamento do Empreendimento
            </CardTitle>
            <CardDescription>
              Utilize o mapa para demarcar o empreendimento
            </CardDescription>
          </div>

          <div className={`flex items-center gap-2 mt-1 }`}>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setIframeExpanded(prev => !prev)}
            >
              {iframeExpanded ? 'Reduzir' : 'Maximizar'}
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex border-b border-gray-200 mb-4">
          {Object.entries(mapasConfig).map(([key, config]) => {
            const IconComponent = config.icon;
            const isAtivo = mapaAtivo === key;
            const corClasses = {
              blue: isAtivo ? 'border-blue-500 text-blue-600 bg-blue-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
              red: isAtivo ? 'border-red-500 text-red-600 bg-red-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300',
              green: isAtivo ? 'border-green-500 text-green-600 bg-green-50' : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
            };

            return (
              <button
                key={key}
                type="button"
                className={`flex items-center px-4 py-2 text-sm font-medium border-b-2 transition-colors ${corClasses[config.cor as keyof typeof corClasses]}`}
                onClick={() => setMapaAtivo(key)}
              >
                <IconComponent className="w-4 h-4 mr-2" />
                {config.label}
              </button>
            );
          })}
        </div>

        <div className={`border rounded-lg overflow-hidden ${iframeExpanded ? 'fixed inset-4 z-50 bg-white shadow-xl' : ''}`}
          onMouseLeave={() => setIframeExpanded(false)}>
          {iframeSrc ? (
            <iframe
              key={iframeKey}
              src={iframeSrc}
              width="100%"
              height={iframeExpanded ? "900" : "600"}
              frameBorder="0"
              title={`Mapa ${mapaAtivo}`}
              className="block"
            />
          ) : (
            <div className="flex h-[600px] items-center justify-center bg-gray-50 px-6 text-center text-sm text-gray-500">
              Preencha o endereço do empreendimento para renderizar automaticamente a localização no mapa.
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
          <div>
            <Label htmlFor="latitude">Latitude *</Label>
            <Input
              id="latitude"
              type="text"
              value={coordenadas.lat}
              onChange={(e) => handleCoordenadasChange('lat', e.target.value)}
              placeholder="Ex: -12.9714"
              required
            />
          </div>
          <div>
            <Label htmlFor="longitude">Longitude *</Label>
            <Input
              id="longitude"
              type="text"
              value={coordenadas.lng}
              onChange={(e) => handleCoordenadasChange('lng', e.target.value)}
              placeholder="Ex: -38.5014"
              required
            />
          </div>
        </div>

        {(!coordenadas.lat || !coordenadas.lng) && (
          <div className="mt-2 text-blue-900 bg-blue-50 border border-blue-200 rounded p-2 text-sm flex items-center">
            <div className="flex-1">
              Para buscar as coordenadas geográficas, clique no símbolo "?" ao lado e siga o tutorial.
            </div>
            <Dialog>
              <DialogTrigger asChild>
                <button type="button" className="ml-2 p-1 rounded-full hover:bg-blue-100" title="Como obter as coordenadas?">
                  <HelpCircle className="w-5 h-5 text-blue-700" />
                </button>
              </DialogTrigger>
              <DialogContent className="max-w-lg p-0 overflow-hidden"> {}
                <DialogHeader className="p-6 pb-2">
                  <DialogTitle>Como obter as coordenadas no Google Maps</DialogTitle>
                </DialogHeader>

                <div className="max-h-[70vh] overflow-y-auto p-6 pt-0 space-y-4 custom-scrollbar">
                  <p>
                    1. Acesse o Google Maps no mapa acima, clicando no símbolo circulado em vermelho (veja a imagem abaixo), ou clique a seguir em
                    <a
                      href={linkGoogleMaps || 'https://www.google.com/maps'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-semibold ml-1"
                    >
                      Abrir no Google Maps
                    </a>;
                  </p>

                  <div className="w-full overflow-hidden rounded-lg border border-gray-200">
                    <img
                      src="/images/tutorial-maps1.png"
                      alt="Tutorial do Google Maps - Parte 1"
                      className="w-full h-auto object-cover"
                    />
                  </div>

                  <p>2. Localize o endereço do empreendimento e clique com o botão esquerdo;</p>

                  <p>
                    3. Será exibido um retângulo branco no centro da parte inferior da tela, onde é possível ver os valores das coordenadas (o primeiro é a latitude e o segundo é a longitude);
                  </p>

                  <div className="w-full overflow-hidden rounded-lg border border-gray-200">
                    <img
                      src="/images/tutorial-maps2.png"
                      alt="Tutorial do Google Maps - Parte 2"
                      className="w-full h-auto object-cover"
                    />
                  </div>

                  <p>
                    4. Digite esses valores nos campos de latitude e longitude na seção de "Mapeamento do Empreendimento".
                  </p>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}

        <div className="mt-4">
          <Label htmlFor="arquivo_geobahia">Arquivo do mapeamento (opcional)</Label>
          <Input
            id="arquivo_geobahia"
            type="file"
            multiple
            onChange={handleFileChange}
            className="mt-1"
          />
          <p className="text-sm text-gray-500 mt-1">
            Formatos aceitos: PDF, DOC, ZIP, RAR, PNG (máx. 10MB)
          </p>
        </div>
      </CardContent>
    </Card>
  );
}


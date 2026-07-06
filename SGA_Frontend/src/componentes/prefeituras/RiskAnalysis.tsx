import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Brain, AlertOctagon, Target, CheckCircle } from 'lucide-react';

interface RiskAnalysisProps {
  prefeitura: any[];
  denuncias: any[];
  fiscalizacoes: any[];
}

type AnalysisResult = {
  principais_riscos: { risco: string; nivel: string; justificativa: string }[];
  areas_prioritarias: { area: string; motivo: string }[];
  recomendacoes_preventivas: string[];
  error?: string;
} | { error: string } | null;

export default function RiskAnalysis(props: RiskAnalysisProps) {
  const { prefeitura, denuncias, fiscalizacoes } = props;
  const [analysis, setAnalysis] = useState<AnalysisResult>(null);
  const [loading, setLoading] = useState(false);

  const handleAnalysis = async () => {
    setLoading(true);
    setAnalysis(null);

    setLoading(false);
  };

  return (
    <Card className="h-full bg-white/80 backdrop-blur-sm border-0 shadow-lg">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          Análise de Risco com IA
          <Button onClick={handleAnalysis} disabled={loading} size="sm">
            <Brain className="w-4 h-4 mr-2" />
            {loading ? 'Analisando...' : 'Gerar Análise'}
          </Button>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {!analysis ? (
          <div className="text-center text-gray-500">Clique em "Gerar Análise" para obter insights.</div>
        ) : analysis.error ? (
          <div className="text-center text-red-500">{analysis.error}</div>
        ) : (

          'principais_riscos' in analysis ? (
            <div className="space-y-4 text-sm">
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2"><AlertOctagon className="w-4 h-4 text-red-600" />Principais Riscos</h4>
                <ul className="list-disc list-inside space-y-1">
                  {analysis.principais_riscos.map((item, i) => <li key={i}><strong>{item.risco}</strong> ({item.nivel}): {item.justificativa}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2"><Target className="w-4 h-4 text-blue-600" />Áreas Prioritárias</h4>
                <ul className="list-disc list-inside space-y-1">
                  {analysis.areas_prioritarias.map((item, i) => <li key={i}><strong>{item.area}</strong>: {item.motivo}</li>)}
                </ul>
              </div>
              <div>
                <h4 className="font-semibold flex items-center gap-2 mb-2"><CheckCircle className="w-4 h-4 text-green-600" />Recomendações Preventivas</h4>
                <ul className="list-disc list-inside space-y-1">
                  {analysis.recomendacoes_preventivas.map((item, i) => <li key={i}>{item}</li>)}
                </ul>
              </div>
            </div>
          ) : null
        )}
      </CardContent>
    </Card>
  );
}
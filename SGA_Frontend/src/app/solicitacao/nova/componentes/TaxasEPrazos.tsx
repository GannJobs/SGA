

"use client";

import { useMemo, useCallback } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { DollarSign, Check, Clock, Info } from "lucide-react";

export interface ITaxa {
  nome: string;
  valor: number;
  tipo?: number;
  tipoL?: number;
}

export interface IPrazo {
  nome: string;
  prazo: number;
  prazo_analise?: number;
  tipoL?: number;
}

const SIGLA_PARA_TIPOL: Record<string, number> = {
  "LP": 1, "LI": 2, "LO": 3, "LS": 4,
  "LOC": 5, "LAR": 6, "LIO": 7, "LAU": 8, "LR": 9, "LAA": 10,
};

const TIPOL_PARA_SIGLA: Record<number, string> = Object.fromEntries(
  Object.entries(SIGLA_PARA_TIPOL).map(([k, v]) => [v, k])
);

function normalizarPorte(porte: string): string {
  const p = porte.trim().toLowerCase().replace(" porte", "");
  const map: Record<string, string> = {
    micro: "Micro Porte",
    pequeno: "Pequeno Porte",
    "pequeno_medio": "Pequeno Porte",
    medio: "Médio Porte",
    médio: "Médio Porte",
    "medio_grande": "Grande Porte",
    grande: "Grande Porte",
    macro: "Macro Porte",
  };
  return map[p] ?? `${porte.trim()} Porte`;
}

const TIPOS_SOLICITACAO_LABEL: Record<number, string> = {
  1: "Licenciamento Ambiental"
};

interface TaxasEPrazosProps {
  taxasEntidade: ITaxa[];
  prazosEntidade: IPrazo[];
  tipo: number;
  municipio?: string;
  formatarPrazo: (dias: number) => string;
  porte?: string;
  tipoLicenciamento?: number | null;
}

export function TaxasEPrazos({
  taxasEntidade,
  prazosEntidade,
  tipo,
  municipio,
  formatarPrazo,
  porte,
  tipoLicenciamento,
}: TaxasEPrazosProps) {

  const taxasUnicas = useMemo(() => {
    const seen = new Set<string>();
    return taxasEntidade.filter(t => {
      const key = `${t.nome}|${t.tipo}|${t.tipoL}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [taxasEntidade]);

  const taxasVisiveis = useMemo(() => {
    if (tipo === 1 && tipoLicenciamento) {

      return taxasUnicas.filter(t => t.tipo === 1 && t.tipoL === tipoLicenciamento);
    }

    return taxasUnicas.filter(t => t.tipo === tipo);
  }, [taxasUnicas, tipo, tipoLicenciamento]);

  const prazosUnicos = useMemo(() => {
    const seen = new Set<string>();
    return prazosEntidade.filter(p => {
      const key = `${p.nome}|${p.tipoL ?? ""}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [prazosEntidade]);

  const porteNormalizado = useMemo(() => {
    if (tipo !== 1 || !porte) return "Pequeno Porte";
    return normalizarPorte(porte);
  }, [tipo, porte]);

  const prazoSelecionado = useMemo((): IPrazo | undefined => {
    if (tipo === 1 && tipoLicenciamento) {

      const especifico = prazosUnicos.find(p => p.tipoL === tipoLicenciamento);
      if (especifico) return especifico;

      return prazosUnicos.find(p => p.nome === "Licenciamento Ambiental" && p.tipoL === undefined);
    }
    const nomeAlvo = TIPOS_SOLICITACAO_LABEL[tipo];
    return prazosUnicos.find(p => p.nome === nomeAlvo);
  }, [prazosUnicos, tipo, tipoLicenciamento]);

  const taxaSelecionada = useMemo((): ITaxa | undefined => {
    if (tipo === 1 && tipoLicenciamento) {
      return taxasUnicas.find(t =>
        t.tipo === 1 &&
        t.tipoL === tipoLicenciamento &&
        t.nome.endsWith(porteNormalizado)
      );
    }
    if (tipo !== 1) {
      const nomeAlvo = TIPOS_SOLICITACAO_LABEL[tipo];
      return taxasUnicas.find(t => t.nome === nomeAlvo && t.tipo === tipo);
    }
    return undefined;
  }, [taxasUnicas, tipo, tipoLicenciamento, porteNormalizado]);

  function isLinhaAtual(taxa: ITaxa): boolean {
    if (tipo === 1 && tipoLicenciamento) {
      return taxa.tipo === 1 && taxa.tipoL === tipoLicenciamento && taxa.nome.endsWith(porteNormalizado);
    }
    return taxa.tipo === tipo && !taxa.tipoL;
  }

  function isLinhaDoTipo(taxa: ITaxa): boolean {
    if (tipo === 1 && tipoLicenciamento) return taxa.tipo === 1 && taxa.tipoL === tipoLicenciamento;
    return taxa.tipo === tipo;
  }

  function prazoParaTaxa(taxa: ITaxa): IPrazo | undefined {
    if (taxa.tipo === 1 && taxa.tipoL !== undefined) {
      const especifico = prazosUnicos.find(p => p.tipoL === taxa.tipoL);
      if (especifico) return especifico;
      return prazosUnicos.find(p => p.nome === "Licenciamento Ambiental" && p.tipoL === undefined);
    }
    const nomeAlvo = TIPOS_SOLICITACAO_LABEL[taxa.tipo ?? 0];
    return prazosUnicos.find(p => p.nome === nomeAlvo);
  }

  const tipoLicenciamentoNome = useMemo(() => {
    if (tipo !== 1 || !tipoLicenciamento) return null;
    const sigla = TIPOL_PARA_SIGLA[tipoLicenciamento];
    const nomes: Record<number, string> = {
      1: "Licença Prévia (LP)", 2: "Licença de Instalação (LI)",
      3: "Licença de Operação (LO)", 4: "Licença Simplificada (LS)",
      5: "Licença de Operação Corretiva (LOC)", 6: "Licença Ambiental de Recuperação (LAR)",
      7: "Licença de Instalação e Operação (LIO)", 8: "Licença Ambiental Unificada (LAU)",
      9: "Licença Ambiental de Regularização (LR)", 10: "Licença Ambiental de Alteração (LAA)",
    };
    return nomes[tipoLicenciamento] ?? null;
  }, [tipo, tipoLicenciamento]);

  const tipoLabel = TIPOS_SOLICITACAO_LABEL[tipo] ?? "";
  const licenciamentoAplicavel = tipo !== 1 || !!tipoLicenciamento;

  return (
    <Card className="w-full shadow-md rounded-2xl border border-gray-200">
      <CardHeader className="flex flex-row items-center gap-2">
        <DollarSign className="w-5 h-5 text-green-600" />
        <CardTitle className="text-lg font-semibold">
          Taxas e Prazos — {municipio || "Município"}
        </CardTitle>
        {(taxaSelecionada || prazoSelecionado) && (
          <div className="ml-auto flex gap-2">
            {taxaSelecionada && (
              <Badge variant="secondary" className="bg-green-100 text-green-700">
                Taxa: R$ {taxaSelecionada.valor.toFixed(2)}
              </Badge>
            )}
            {prazoSelecionado && (
              <Badge variant="secondary" className="bg-blue-100 text-blue-700">
                Prazo: {formatarPrazo(prazoSelecionado.prazo)}
              </Badge>
            )}
          </div>
        )}
      </CardHeader>

      <CardContent>
        {taxasVisiveis.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <DollarSign className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p>Selecione um município para visualizar as taxas e prazos</p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg">
            <Table>
              <TableHeader>
                <TableRow className="bg-gray-50">
                  <TableHead>Tipo de Solicitação</TableHead>
                  <TableHead className="text-center">Média da Taxa (R$)</TableHead>
                  <TableHead className="text-center">Validade Estimada</TableHead>
                  <TableHead className="text-center">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {taxasVisiveis.map((taxa, index) => {
                  const prazo = prazoParaTaxa(taxa);
                  const selecionada = isLinhaAtual(taxa);
                  const doTipo = isLinhaDoTipo(taxa);

                  return (
                    <TableRow
                      key={`${taxa.nome}|${taxa.tipo}|${taxa.tipoL ?? ""}|${index}`}
                      className={`hover:bg-gray-50 transition-colors ${
                        selecionada ? "bg-blue-50 border-l-4 border-l-blue-500" : ""
                      }`}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {taxa.nome}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        R$ {taxa.valor.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-center">
                        {prazo ? (
                          <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-300">
                            {formatarPrazo(prazo.prazo)}
                          </Badge>
                        ) : (
                          <span className="text-gray-500 text-sm">—</span>
                        )}
                      </TableCell>
                      <TableCell className="text-center">
                        {selecionada ? (
                          <Badge className="bg-green-100 text-green-700 border-green-300">
                            <Check className="h-3 w-3 mr-1" />
                            Selecionada
                          </Badge>
                        ) : doTipo ? (
                          <Badge variant="outline" className="bg-yellow-100 text-yellow-700 border-yellow-300">
                            Disponível
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="bg-gray-100 text-gray-500 border-gray-300">
                            Outro tipo
                          </Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {tipo === 1 && !licenciamentoAplicavel && (
          <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
            <div className="flex items-center gap-2">
              <Info className="h-5 w-5 text-yellow-600" />
              <h4 className="font-semibold text-yellow-800">Licenciamento Não Aplicável</h4>
            </div>
            <p className="text-yellow-700 text-sm mt-2">
              Selecione um tipo de licenciamento (LP, LI, LO…) para visualizar as taxas e prazos correspondentes.
            </p>
          </div>
        )}

        {(taxaSelecionada || prazoSelecionado) && licenciamentoAplicavel && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {taxaSelecionada && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <DollarSign className="h-5 w-5 text-green-600" />
                  <h4 className="font-semibold text-green-800">Taxa Aplicável</h4>
                </div>
                <p className="text-green-700 text-sm mt-2">
                  Para <strong>{tipoLabel}</strong>
                  {tipoLicenciamentoNome && <> — <strong>{tipoLicenciamentoNome}</strong></>}
                  {tipo === 1 && <> — <strong>{porteNormalizado}</strong></>}
                  {" "}será aplicada a taxa na faixa de{" "}
                  <strong>R$ {taxaSelecionada.valor.toFixed(2)}</strong>.
                </p>
              </div>
            )}
            {prazoSelecionado && (
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-blue-600" />
                  <h4 className="font-semibold text-blue-800">Validade Estimada</h4>
                </div>
                <p className="text-blue-700 text-sm mt-2">
                  A validade estimada para <strong>{tipoLabel}</strong>
                  {tipoLicenciamentoNome && <> — <strong>{tipoLicenciamentoNome}</strong></>}
                  {" "}é de <strong>{formatarPrazo(prazoSelecionado.prazo)}</strong>.
                </p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
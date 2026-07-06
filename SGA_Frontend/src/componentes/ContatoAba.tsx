"use client";

import { useEffect, useState, Fragment } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ContatoSolicitacaoService } from "@/services/solicitacao/ContatoSolicitacaoService";
import { composeAnexoLabel, downloadArquivoFromBackend } from "@/utils/getImageFromS3";

export interface IUsuarioSistemaBase {
  first_name: string;
  last_name: string;
  email: string;
}

export interface IUsuarioBase {
  cpf: string;
  cnpj: string | null;
  usuario_sistema: IUsuarioSistemaBase;
}

export interface IContatoBase {
  id: number;
  usuario: IUsuarioBase;
  tipo: number;
}

interface ContatoAbaProps<T extends IContatoBase> {
  processoId: string;
  descricaoContexto: string;
}

export default function ContatoAba<T extends IContatoBase>({ processoId, descricaoContexto }: ContatoAbaProps<T>) {
  const [contatos, setContatos] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const contatoService = new ContatoSolicitacaoService();

  useEffect(() => {
    const fetch = async () => {
      setLoading(true);
      try {
        const contatosApi = await contatoService.getContatosBySolicitacao(processoId);
        setContatos(contatosApi);
      } catch (err) {
        console.error("Erro ao carregar contatos:", err);
      } finally {
        setLoading(false);
      }
    };

    if (processoId) fetch();
  }, [processoId]);

  const formatCpfCnpj = (cpf: string | null, cnpj: string | null): any => {
    if (cpf) return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, "$1.$2.$3-$4");
    if (cnpj) return cnpj.replace(/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/, "$1.$2.$3/$4-$5");
    return null;
  };

  const formatNome = (c: T): any => {
    if (c.usuario) {
      const { first_name, last_name } = c.usuario.usuario_sistema;
      return `${first_name} ${last_name}`.trim();
    }
    return null;
  };

  const getTipoLabel = (tipo: number): string => {
    switch (tipo) {
      case 0:
        return "Entidade";
      case 1:
        return "Requerente";
      case 2:
        return "Procurador";
      case 3:
        return "Responsável Técnico";
      default:
        return "Outro";
    }
  };

  const getTipoColor = (tipo: number): string => {
    switch (tipo) {
      case 1:
        return "bg-blue-100 text-blue-800 border-blue-200";
      case 2:
        return "bg-purple-100 text-purple-800 border-purple-200";
      case 3:
        return "bg-green-100 text-green-800 border-green-200";
      default:
        return "bg-gray-100 text-gray-800 border-gray-200";
    }
  };

  const isRequerenteOuProcurador = (tipo: number): boolean => {
    return tipo === 1 || tipo === 2;
  };

  const getTipoCNPJ = (tipo: number): string => {
    switch (tipo) {
      case 1:
        return "Matriz";
      case 2:
        return "Filial";
      default:
        return "Não informado";
    }
  };

  const formatarData = (data: string | null): string => {
    if (!data) return "Não informado";
    try {
      return new Date(data).toLocaleDateString('pt-BR');
    } catch {
      return data;
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse">
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4"></div>
            <div className="space-y-3">
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
              <div className="h-4 bg-gray-200 rounded"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contatos do Processo</CardTitle>
        <CardDescription>
          {`Contatos associados a este processo de ${descricaoContexto}.`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">CPF/CNPJ</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nome Completo</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">E-mail</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tipo</th>
                {contatos.some(c => isRequerenteOuProcurador(c.tipo)) && (
                  <th className="px-4 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider w-10"></th>
                )}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {contatos.map((contato) => (
                <Fragment key={contato.id}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-mono">
                      {formatCpfCnpj(contato?.usuario?.cpf, contato?.usuario?.cnpj) || formatCpfCnpj(null, contato?.entidade?.cnpj)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{formatNome(contato) || contato?.entidade?.nome}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {contato?.usuario?.usuario_sistema?.email || "--"}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold border ${getTipoColor(contato.tipo)}`}>
                        {getTipoLabel(contato.tipo)}
                      </span>
                    </td>
                    {isRequerenteOuProcurador(contato.tipo) && (
                      <td className="px-4 py-4 text-center">
                        <button
                          onClick={() => setExpandedId(expandedId === contato.id ? null : contato.id)}
                          className="text-gray-400 hover:text-gray-600 transition-colors"
                        >
                          <svg
                            className={`w-5 h-5 transform transition-transform ${expandedId === contato.id ? 'rotate-90' : ''}`}
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>
                        </button>
                      </td>
                    )}
                  </tr>

                  {isRequerenteOuProcurador(contato.tipo) && expandedId === contato.id && (
                    <tr className="bg-blue-50 border-b border-gray-200">
                      <td colSpan={5} className="px-6 py-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {(contato?.usuario?.contato?.telefone || contato?.usuario?.contato?.celular) && (
                            <div>
                              <span className="text-sm font-medium text-gray-600">Número de Contato</span>
                              <p className="text-sm text-gray-900">
                                {contato?.usuario?.contato?.telefone && `Tel: ${contato.usuario.contato.telefone}`}
                                {contato?.usuario?.contato?.celular && ` / Cel: ${contato.usuario.contato.celular}`}
                              </p>
                            </div>
                          )}

                          {contato?.usuario?.cpf && contato?.usuario?.data_nascimento && (
                            <div>
                              <span className="text-sm font-medium text-gray-600">Data de Nascimento</span>
                              <p className="text-sm text-gray-900">
                                {formatarData(contato.usuario.data_nascimento)}
                              </p>
                            </div>
                          )}

                          {contato?.usuario?.cnpj && contato?.usuario?.tipo && (
                            <div>
                              <span className="text-sm font-medium text-gray-600">Tipo de CNPJ</span>
                              <p className="text-sm text-gray-900">{getTipoCNPJ(contato.usuario.tipo)}</p>
                            </div>
                          )}

                          {contato?.usuario?.cnpj && contato?.usuario?.comprovante_inscricao_estadual && (
                            <div>
                              <span className="text-sm font-medium text-gray-600">Comprovante de Inscrição Estadual</span>
                              <p className="text-sm text-gray-900">
                                <button
                                  type="button"
                                  onClick={() => {
                                    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(
                                      /\/+$/,
                                      ""
                                    );
                                    const comprovante = contato.usuario.comprovante_inscricao_estadual;
                                    const nomeArquivo =
                                      typeof comprovante === "object" && comprovante !== null
                                        ? composeAnexoLabel(
                                            comprovante as { nome?: string; arquivo?: string },
                                            "comprovante-inscricao-estadual"
                                          )
                                        : "comprovante-inscricao-estadual";
                                    void downloadArquivoFromBackend(comprovante, nomeArquivo, baseUrl);
                                  }}
                                  className="text-blue-600 hover:text-blue-800 underline cursor-pointer"
                                >
                                  Baixar Documento
                                </button>
                              </p>
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>

        {contatos.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-500 border-2 border-dashed rounded-lg mt-4">
            <div className="flex flex-col items-center">
              <svg className="w-12 h-12 text-gray-400 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
              </svg>
              <p className="font-medium text-lg mb-2">Nenhum contato encontrado</p>
              <p className="text-sm">Não há requerentes ou procuradores associados a este processo.</p>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
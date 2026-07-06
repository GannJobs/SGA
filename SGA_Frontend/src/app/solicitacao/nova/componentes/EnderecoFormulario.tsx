"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Check, Loader2, MapPin, Search } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";

type SelectComBuscaOption = { id: number; nome: string; estado?: { nome: string } };

const formatarCep = (value: string) =>
  value
    .replace(/\D/g, "")
    .replace(/(\d{5})(\d)/, "$1-$2")
    .replace(/(-\d{3})\d+?$/, "$1");

const SelectComBusca = ({
  options,
  value,
  onChange,
  placeholder = "Selecione ou digite para buscar...",
  disabled = false,
}: {
  options: Array<SelectComBuscaOption>;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  disabled?: boolean;
}) => {
  const [busca, setBusca] = useState("");
  const [aberto, setAberto] = useState(false);

  const opcoesFiltradas = useMemo(() => {
    if (!busca.trim()) return options;

    const termoBusca = busca.toLowerCase();
    return options.filter(
      (opcao) =>
        opcao.nome.toLowerCase().includes(termoBusca) ||
        (opcao.estado && opcao.estado.nome.toLowerCase().includes(termoBusca)),
    );
  }, [options, busca]);

  const opcaoSelecionada = options.find((opcao) => opcao.nome === value);

  return (
    <div className="relative">
      <div className="relative">
        <Input
          value={aberto ? busca : opcaoSelecionada?.nome || value || ""}
          onChange={(e) => {
            setBusca(e.target.value);
            if (!aberto) setAberto(true);
          }}
          onFocus={() => setAberto(true)}
          placeholder={placeholder}
          disabled={disabled}
          className="pr-10"
        />
        <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
      </div>

      {aberto && !disabled && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setAberto(false)} />
          <div className="absolute z-20 w-full mt-1 bg-white border border-gray-200 rounded-md shadow-lg max-h-60 overflow-auto">
            {opcoesFiltradas.length === 0 ? (
              <div className="p-3 text-sm text-gray-500">Nenhuma opção encontrada</div>
            ) : (
              opcoesFiltradas.map((opcao) => (
                <div
                  key={opcao.id}
                  className="p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                  onClick={() => {
                    onChange(opcao.nome);
                    setBusca("");
                    setAberto(false);
                  }}
                >
                  <div className="flex items-center gap-2">
                    <MapPin className="h-4 w-4 text-gray-400" />
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">{opcao.nome}</div>
                      {opcao.estado && <div className="text-xs text-gray-500">{opcao.estado.nome}</div>}
                    </div>
                    {value === opcao.nome && <Check className="h-4 w-4 text-blue-500" />}
                  </div>
                </div>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
};

export const EnderecoFormulario = memo(
  ({
    titulo,
    endereco,
    onEnderecoChange,
    prefixoId,
    entidades,
    onEntidadeChange,
    estadosCidades,
    mostrarValidacao = false,
    setIdDaCidade,
  }: any) => {
    const [buscandoCep, setBuscandoCep] = useState(false);
    const ultimoCepBuscadoRef = useRef<string>("");
    const timeoutRef = useRef<NodeJS.Timeout | null>(null);

    const handleChange = useCallback(
      (field: string, value: string) => {
        onEnderecoChange(field, value);
      },
      [onEnderecoChange],
    );

    const todasCidades = useMemo(() => {
      if (!estadosCidades?.estados) return [];

      return estadosCidades.estados.flatMap((estadoData: any) =>
        estadoData.cidades.map((cidade: any) => ({
          id: cidade.id,
          nome: cidade.nome,
          estado: cidade.estado,
        })),
      );
    }, [estadosCidades]);

    const normalizarString = (str: string): string => {
      return str
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();
    };

    const encontrarCidadeCorrespondente = useCallback(
      (nomeCidadeViaCep: string, ufViaCep: string) => {
        if (!todasCidades || todasCidades.length === 0) {
          return null;
        }

        const nomeNormalizado = normalizarString(nomeCidadeViaCep);
        const ufNormalizado = normalizarString(ufViaCep);

        let cidadeEncontrada = todasCidades.find((cidade: any) => {
          const cidadeNomeNormalizado = normalizarString(cidade.nome);
          const estadoNomeNormalizado = normalizarString(cidade.estado?.nome || "");
          return cidadeNomeNormalizado === nomeNormalizado && estadoNomeNormalizado === ufNormalizado;
        });

        if (!cidadeEncontrada) {
          cidadeEncontrada = todasCidades.find((cidade: any) => {
            const cidadeNomeNormalizado = normalizarString(cidade.nome);
            return cidadeNomeNormalizado === nomeNormalizado;
          });
        }

        if (!cidadeEncontrada) {
          cidadeEncontrada = todasCidades.find((cidade: any) => {
            const cidadeNomeNormalizado = normalizarString(cidade.nome);
            return (
              cidadeNomeNormalizado.includes(nomeNormalizado) ||
              nomeNormalizado.includes(cidadeNomeNormalizado)
            );
          });
        }

        return cidadeEncontrada;
      },
      [todasCidades],
    );

    const buscarCep = useCallback(
      async (cep: string) => {
        if (prefixoId === "emp") {
          return;
        }

        const cepLimpo = cep.replace(/\D/g, "");
        if (cepLimpo.length !== 8) {
          return;
        }

        if (ultimoCepBuscadoRef.current === cepLimpo) {
          return;
        }
        setBuscandoCep(true);
        ultimoCepBuscadoRef.current = cepLimpo;

        try {
          const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`);

          if (!response.ok) {
            throw new Error("Erro na resposta da API");
          }

          const data = await response.json();

          if (data.erro) {
            toast.error("CEP não encontrado. Verifique o CEP informado.");
            return;
          }

          const campoLocalidade = prefixoId === "emp" ? "municipio" : "cidade";
          let cidadeNome = data.localidade || "";
          let estadoNome = data.uf || "";

          if (cidadeNome && estadoNome && todasCidades.length > 0) {
            const cidadeEncontrada = encontrarCidadeCorrespondente(cidadeNome, estadoNome);

            if (cidadeEncontrada) {

              cidadeNome = cidadeEncontrada.nome;
              estadoNome = cidadeEncontrada.estado?.nome || estadoNome;

              if (prefixoId === "emp" && setIdDaCidade) {
                setIdDaCidade(cidadeEncontrada.id.toString());

                if (entidades && onEntidadeChange) {
                  const entidadeCorrespondente = entidades.find(
                    (e: any) => normalizarString(e.cidade_nome) === normalizarString(cidadeNome)
                  );
                  if (entidadeCorrespondente) {
                    handleChange("entidade_id", entidadeCorrespondente.id.toString());
                    onEntidadeChange(entidadeCorrespondente);
                  }
                }
              }
            } else {
              console.warn(`Cidade "${cidadeNome}" não encontrada na lista de cidades disponíveis`);
            }
          }

          const atualizacoes: Array<{ campo: string; valor: string }> = [];

          if (data.logradouro) {
            atualizacoes.push({ campo: "logradouro", valor: data.logradouro });
          }
          if (data.bairro) {
            atualizacoes.push({ campo: "bairro", valor: data.bairro });
          }
          if (data.complemento) {
            atualizacoes.push({ campo: "complemento", valor: data.complemento });
          }
          if (cidadeNome) {
            atualizacoes.push({ campo: campoLocalidade, valor: cidadeNome });
          }
          if (estadoNome) {
            atualizacoes.push({ campo: "uf", valor: estadoNome });
          }

          atualizacoes.forEach(({ campo, valor }) => {
            handleChange(campo, valor);
          });

          toast.success("CEP encontrado! Campos preenchidos automaticamente.");
        } catch (error) {
          console.error("Erro ao buscar CEP:", error);
          toast.error("Erro ao buscar CEP. Tente novamente.");
        } finally {
          setBuscandoCep(false);
        }
      },
      [handleChange, prefixoId, estadosCidades, entidades, onEntidadeChange, todasCidades, encontrarCidadeCorrespondente, setIdDaCidade],
    );

    useEffect(() => {

      if (prefixoId === "emp") {
        return;
      }

      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      const cepLimpo = endereco.cep?.replace(/\D/g, "");

      if (
        cepLimpo &&
        cepLimpo.length === 8 &&
        !buscandoCep &&
        ultimoCepBuscadoRef.current !== cepLimpo
      ) {

        timeoutRef.current = setTimeout(() => {
          buscarCep(endereco.cep);
        }, 800);
      }

      return () => {
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current);
        }
      };
    }, [endereco.cep, buscarCep, buscandoCep, prefixoId]);

    const isCampoValido = (valor: string) => {
      return valor && valor.trim() !== "";
    };

    const campoLocalidade = prefixoId === "emp" ? "municipio" : "cidade";
    const valorLocalidade = endereco[campoLocalidade];

    return (
      <div className="border-t pt-4">
        {titulo && (
          <h4 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <MapPin className="h-4 w-4" />
            {titulo}
          </h4>
        )}

        {prefixoId === "emp" && (
          <div className="mb-4">
            <Label htmlFor={`${prefixoId}_${campoLocalidade}`} className="flex items-center gap-1">
              Município do Empreendimento *
              {mostrarValidacao && !isCampoValido(valorLocalidade) && (
                <span className="text-red-500">●</span>
              )}
            </Label>
            <SelectComBusca
              options={todasCidades}
              value={valorLocalidade}
              onChange={(cidadeNome) => {
                handleChange(campoLocalidade, cidadeNome);

                const cidadeSelecionada = todasCidades.find((c: any) => c.nome === cidadeNome);
                if (cidadeSelecionada) {

                  setIdDaCidade(cidadeSelecionada.id.toString());
                  handleChange("uf", cidadeSelecionada.estado.nome);

                  if (entidades) {
                    const entidadeCorrespondente = entidades.find((e: any) => e.cidade_nome === cidadeNome);
                    if (entidadeCorrespondente) {
                      handleChange("entidade_id", entidadeCorrespondente.id.toString());
                      onEntidadeChange?.(entidadeCorrespondente);
                    }
                  }
                }
              }}
              placeholder="Digite o nome da cidade..."
            />
            <p className="text-sm text-gray-500 mt-1">
              Ao selecionar a cidade, o estado será preenchido automaticamente e as taxas/prazos serão
              carregados
            </p>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <Label htmlFor={`${prefixoId}_logradouro`} className="flex items-center gap-1">
              Logradouro *
              {mostrarValidacao && !isCampoValido(endereco.logradouro) && (
                <span className="text-red-500">●</span>
              )}
            </Label>
            <Input
              id={`${prefixoId}_logradouro`}
              value={endereco.logradouro}
              onChange={(e) => handleChange("logradouro", e.target.value)}
              placeholder="Rua, Avenida, etc."
              className={mostrarValidacao && !isCampoValido(endereco.logradouro) ? "border-red-300" : ""}
            />
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_numero`} className="flex items-center gap-1">
              Número *
              {mostrarValidacao && !isCampoValido(endereco.numero) && <span className="text-red-500">●</span>}
            </Label>
            <Input
              id={`${prefixoId}_numero`}
              value={endereco.numero}
              onChange={(e) => handleChange("numero", e.target.value)}
              placeholder="Número"
              className={mostrarValidacao && !isCampoValido(endereco.numero) ? "border-red-300" : ""}
            />
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_complemento`}>Complemento</Label>
            <Input
              id={`${prefixoId}_complemento`}
              value={endereco.complemento}
              onChange={(e) => handleChange("complemento", e.target.value)}
              placeholder="Complemento"
            />
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_bairro`} className="flex items-center gap-1">
              Bairro *
              {mostrarValidacao && !isCampoValido(endereco.bairro) && <span className="text-red-500">●</span>}
            </Label>
            <Input
              id={`${prefixoId}_bairro`}
              value={endereco.bairro}
              onChange={(e) => handleChange("bairro", e.target.value)}
              placeholder="Bairro"
              className={mostrarValidacao && !isCampoValido(endereco.bairro) ? "border-red-300" : ""}
            />
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_cep`} className="flex items-center gap-1">
              CEP *
              {mostrarValidacao && endereco.cep.length !== 9 && <span className="text-red-500">●</span>}
            </Label>
            <div className="relative">
              <Input
                id={`${prefixoId}_cep`}
                value={endereco.cep}
                onChange={(e) => handleChange("cep", formatarCep(e.target.value))}
                placeholder="00000-000"
                maxLength={9}
                className={mostrarValidacao && endereco.cep.length !== 9 ? "border-red-300" : ""}
                disabled={buscandoCep}
              />
              {buscandoCep && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
                </div>
              )}
            </div>
            {buscandoCep && (
              <p className="text-xs text-blue-600 mt-1 flex items-center gap-1">
                <Loader2 className="h-3 w-3 animate-spin" />
                Buscando informações do CEP...
              </p>
            )}
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_localidade_hidden`}>{prefixoId === "emp" ? "Município" : "Cidade"} *</Label>
            <Input
              id={`${prefixoId}_localidade_hidden`}
              value={valorLocalidade}
              readOnly
              className="bg-gray-50"
            />
          </div>

          <div>
            <Label htmlFor={`${prefixoId}_uf_hidden`}>Estado *</Label>
            <Input id={`${prefixoId}_uf_hidden`} value={endereco.uf} readOnly className="bg-gray-50" />
          </div>
        </div>
      </div>
    );
  },
);

EnderecoFormulario.displayName = "EnderecoFormulario";


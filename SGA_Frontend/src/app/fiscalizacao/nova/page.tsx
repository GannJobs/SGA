"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "react-toastify";
import { FiscalizacaoService } from "@/services/fiscalizacao/FiscalizacaoService";
import { EntidadeService } from "@/services/EntidadeService";
import { ArrowLeft, MapPin, FileText, Calendar as CalendarIcon, CheckCircle2, Search } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TipTapEditor from "@/componentes/TipTapEditor";
import { EnderecoFormulario } from "@/app/solicitacao/nova/componentes/EnderecoFormulario";
import { LocalizacaoService, IEstadosCidadesResponse } from "@/services/DocumentoService";
import { api } from "@/services/Api";

const onlyDigits = (s: string) => s.replace(/\D/g, "");

const isValidCPF = (cpf: string): boolean => {
  cpf = onlyDigits(cpf);
  if (cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += parseInt(cpf.charAt(i)) * (10 - i);
  let rest = (sum * 10) % 11;
  if (rest === 10 || rest === 11) rest = 0;
  if (rest !== parseInt(cpf.charAt(9))) return false;
  sum = 0;
  for (let i = 0; i < 10; i++) sum += parseInt(cpf.charAt(i)) * (11 - i);
  rest = (sum * 10) % 11;
  if (rest === 10 || rest === 11) rest = 0;
  return rest === parseInt(cpf.charAt(10));
};

const isValidCNPJ = (cnpj: string): boolean => {
  cnpj = onlyDigits(cnpj);
  if (cnpj.length !== 14) return false;
  if (/^(\d)\1{13}$/.test(cnpj)) return false;
  const calcDV = (base: string, weights: number[]): number => {
    let sum = 0;
    for (let i = 0; i < weights.length; i++) sum += parseInt(base.charAt(i)) * weights[i];
    const rest = sum % 11;
    return rest < 2 ? 0 : 11 - rest;
  };
  const w1 = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const w2 = [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
  const dv1 = calcDV(cnpj.substring(0, 12), w1);
  if (dv1 !== parseInt(cnpj.charAt(12))) return false;
  const dv2 = calcDV(cnpj.substring(0, 13), w2);
  return dv2 === parseInt(cnpj.charAt(13));
};

const validateDocumento = (doc: string, tipo: string): { valid: boolean; error: string | null } => {
  const digits = onlyDigits(doc);
  if (!tipo) return { valid: false, error: "Selecione o tipo (PF/PJ)" };
  if (tipo === "PF") {
    if (digits.length !== 11) return { valid: false, error: "CPF deve ter 11 dígitos" };
    return isValidCPF(digits) ? { valid: true, error: null } : { valid: false, error: "CPF inválido" };
  }
  if (tipo === "PJ") {
    if (digits.length !== 14) return { valid: false, error: "CNPJ deve ter 14 dígitos" };
    return isValidCNPJ(digits) ? { valid: true, error: null } : { valid: false, error: "CNPJ inválido" };
  }
  return { valid: false, error: "Tipo inválido" };
};

export default function NovaFiscalizacao() {

  const [justificativa, setJustificativa] = useState("");
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");

  const [rTipo, setRTipo] = useState<string>("");
  const [cpf, setCpf] = useState<string>("");
  const [cnpj, setCnpj] = useState<string>("");
  const [nomeFantasia, setNomeFantasia] = useState<string>("");
  const [telefone, setTelefone] = useState<string>("");
  const [celular, setCelular] = useState<string>("");
  const [comprovante, setComprovante] = useState<File | null>(null);

  const router = useRouter();
  const service = new FiscalizacaoService();

  type EnderecoForm = {
    logradouro: string;
    numero: string;
    complemento: string;
    bairro: string;
    cep: string;
    municipio?: string;
    cidade?: string;
    uf: string;
  };
  const [enderecoLocal, setEnderecoLocal] = useState<EnderecoForm>({
    logradouro: "",
    numero: "",
    complemento: "",
    bairro: "",
    cep: "",
    municipio: "",
    uf: "",
  });
  const [enderecoRequerente, setEnderecoRequerente] = useState<EnderecoForm>({
    logradouro: "",
    numero: "",
    complemento: "",
    bairro: "",
    cep: "",
    cidade: "",
    uf: "",
  });
  const [estadosCidades, setEstadosCidades] = useState<IEstadosCidadesResponse | null>(null);
  const [mostrarValidacao, setMostrarValidacao] = useState(false);

  const [dataInicio, setDataInicio] = useState<string>(() => {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  });
  const [dataFim, setDataFim] = useState<string>(dataInicio);
  const [saving, setSaving] = useState(false);

  const [usuarioExiste, setUsuarioExiste] = useState<boolean | null>(null);
  const [verificandoUsuario, setVerificandoUsuario] = useState(false);
  const [docError, setDocError] = useState<string | null>(null);
  const [docValid, setDocValid] = useState<boolean>(false);
  const [telefoneWarn, setTelefoneWarn] = useState<string | null>(null);
  const [celularWarn, setCelularWarn] = useState<string | null>(null);

  useEffect(() => {
    if (!dataFim || dataFim < dataInicio) {
      setDataFim(dataInicio);
    }
  }, [dataInicio]);

  useEffect(() => {
    (async () => {
      try {
        const svc = new LocalizacaoService();
        const data = await svc.getEstadosCidades();
        setEstadosCidades(data);
      } catch (err) {
        console.error(err);
      }
    })();
  }, []);

  const getCoordenadasJSON = () => {
    const latNum = parseFloat(latitude);
    const lngNum = parseFloat(longitude);
    if (!Number.isNaN(latNum) && !Number.isNaN(lngNum)) {
      return { lat: latNum, lng: lngNum };
    }
    return undefined;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!justificativa.trim()) {
      toast.error("Justificativa é obrigatória");
      return;
    }

    const coords = getCoordenadasJSON();

    if (!latitude.trim() || !longitude.trim()) {
      toast.error("Latitude e longitude são obrigatórias");
      return;
    }
    if (!coords) {
      toast.error("Coordenadas inválidas");
      return;
    }

    const cepOk = (enderecoLocal.cep || "").length === 9;
    if (!enderecoLocal.logradouro?.trim()) {
      toast.error("Logradouro do local é obrigatório");
      return;
    }
    if (!enderecoLocal.numero?.trim()) {
      toast.error("Número do local é obrigatório");
      return;
    }
    if (!enderecoLocal.bairro?.trim()) {
      toast.error("Bairro do local é obrigatório");
      return;
    }
    if (!cepOk) {
      toast.error("CEP do local é obrigatório e deve estar completo");
      return;
    }
    if (!enderecoLocal.municipio?.trim()) {
      toast.error("Município do local é obrigatório");
      return;
    }
    if (!enderecoLocal.uf?.trim()) {
      toast.error("Estado (UF) do local é obrigatório");
      return;
    }

    if (!cpf.trim() && !cnpj.trim()) {
      toast.error("Informe CPF ou CNPJ do fiscalizado");
      return;
    }

    if (usuarioExiste === null) {
      toast.error("Antes de criar, clique na lupa para verificar o CPF/CNPJ do requerente.");
      return;
    }
    setSaving(true);
    setMostrarValidacao(true);

    try {
      const form = new FormData();
      form.append('justificativa', justificativa.trim());
      form.append('data_inicio', dataInicio);

      form.append('coordenadas', JSON.stringify(coords));

      if (cpf) form.append('cpf', cpf);
      if (cnpj) form.append('cnpj', cnpj);
      if (nomeFantasia) form.append('nome_fantasia', nomeFantasia);
      if (rTipo) form.append('Rtipo', rTipo);
      if (telefone) form.append('telefone', telefone);
      if (celular) form.append('celular', celular);
      if (comprovante) form.append('comprovante', comprovante);

      if (enderecoRequerente.logradouro) form.append('Rlogradouro', enderecoRequerente.logradouro);
      if (enderecoRequerente.numero) form.append('Rnumero', enderecoRequerente.numero);
      if (enderecoRequerente.complemento) form.append('Rcomplemento', enderecoRequerente.complemento);
      if (enderecoRequerente.bairro) form.append('Rbairro', enderecoRequerente.bairro);
      if (enderecoRequerente.cep) form.append('Rcep', enderecoRequerente.cep);
      if (enderecoRequerente.uf) form.append('Ruf', enderecoRequerente.uf);
      if (enderecoRequerente.cidade) form.append('Rmunicipio', enderecoRequerente.cidade);

      if (enderecoLocal.logradouro) form.append('logradouro', enderecoLocal.logradouro);
      if (enderecoLocal.numero) form.append('numero', enderecoLocal.numero);
      if (enderecoLocal.complemento) form.append('complemento', enderecoLocal.complemento);
      if (enderecoLocal.bairro) form.append('bairro', enderecoLocal.bairro);
      if (enderecoLocal.cep) form.append('cep', enderecoLocal.cep);
      if (enderecoLocal.municipio) form.append('municipio', enderecoLocal.municipio);

      const created = await service.createFiscalizacao(form);
      const idFisc = created?.id || created?.Fiscalizacao?.id;

      if (idFisc) {
        router.push(`/fiscalizacao/${idFisc}`);
      }
    } catch (error) {
      console.error(error);
      toast.error("Erro ao criar fiscalização");
    } finally {
      setSaving(false);
    }
  };

  const handleVerificarUsuario = async () => {
    const documentoRaw = rTipo === "PF" ? cpf : cnpj;
    const documento = onlyDigits(documentoRaw);
    const { valid, error } = validateDocumento(documento, rTipo);

    if (!valid) {
      toast.warn(error || "Informe um CPF/CNPJ válido para verificar");
      return;
    }
    setVerificandoUsuario(true);

    try {
      const params = rTipo === "PF" ? { cpf: documento } : { cnpj: documento };
      const response = await api.get<any>("/api/access/usuarios/valid_user/", { params });

      if (response.data.exists) {
        setUsuarioExiste(true);
        toast.info("Usuário já cadastrado no sistema.");
      } else {
        setUsuarioExiste(false);
        toast.success("Usuário não encontrado. Preencha os dados de cadastro.");
      }
    } catch (error) {
      toast.error("Erro ao verificar usuário");
    } finally {
      setVerificandoUsuario(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 lg:p-8">
      <div className="max-w-4xl mx-auto">
        <header className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar
          </Button>
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-gray-800">
              Nova Fiscalização
            </h1>
            <p className="text-gray-600">
              Preencha os dados para criar uma nova fiscalização
            </p>
          </div>
        </header>

        <form onSubmit={handleSubmit}>
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5" />
                  <CardTitle>Informações do Requerente</CardTitle>
                </div>
                <CardDescription>Informe o CPF ou CNPJ do requerente e clique na lupa para verificar se já existe cadastro.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Tipo</label>
                    <Select value={rTipo} onValueChange={(v) => { setRTipo(v); setUsuarioExiste(null); }}>
                      <SelectTrigger className="w-full"><SelectValue placeholder="Tipo" /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="PF">Pessoa Física</SelectItem>
                        <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-sm font-medium">{rTipo === "PJ" ? "CNPJ" : "CPF"}</label>
                    <div className="flex gap-2 w-full">
                      <Input
                        className={`flex-1 ${docError ? "border-red-500 focus-visible:ring-red-500" : docValid ? "border-green-500 focus-visible:ring-green-500" : ""}`}
                        value={rTipo === "PF" ? cpf : cnpj}
                        onChange={(e) => {
                          const raw = e.target.value || "";
                          const digits = onlyDigits(raw);
                          const cap = rTipo === "PF" ? 11 : 14;
                          const capped = digits.slice(0, cap);
                          if (rTipo === "PF") setCpf(capped); else setCnpj(capped);
                          setUsuarioExiste(null);
                          if (rTipo) {
                            const { valid, error } = validateDocumento(capped, rTipo);
                            setDocValid(valid);
                            setDocError(error);
                          } else {
                            setDocValid(false);
                            setDocError(null);
                          }
                        }}
                        onBeforeInput={(e) => {
                          const data = (e as any).nativeEvent?.data ?? "";
                          if (data && /\D/.test(data)) {
                            e.preventDefault();
                            setDocError("Digite apenas números");
                            setDocValid(false);
                          }
                        }}
                        onPaste={(e) => {
                          const text = e.clipboardData.getData("text") || "";
                          const digits = onlyDigits(text);
                          if (digits.length !== text.length) {
                            e.preventDefault();
                            setDocError("Digite apenas números");
                            setDocValid(false);
                            const cap = rTipo === "PF" ? 11 : 14;
                            const capped = digits.slice(0, cap);
                            if (rTipo === "PF") setCpf(capped); else setCnpj(capped);
                          }
                        }}
                        onBlur={(e) => {
                          const digits = onlyDigits(e.target.value || "");
                          if (rTipo) {
                            const { valid, error } = validateDocumento(digits, rTipo);
                            setDocValid(valid);
                            setDocError(error);
                          }
                        }}
                        placeholder="Somente números"
                        inputMode="numeric"
                        pattern="[0-9]*"
                        maxLength={rTipo === "PF" ? 11 : 14}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        onClick={handleVerificarUsuario}
                        disabled={verificandoUsuario}
                      >
                        {verificandoUsuario ? "..." : <Search className="h-4 w-4" />}
                      </Button>
                    </div>
                    {docError && (
                      <span className="text-xs text-red-600">{docError}</span>
                    )}
                    {!docError && docValid && (rTipo === "PF" || rTipo === "PJ") && (
                      <span className="text-xs text-green-600">{rTipo === "PF" ? "CPF válido" : "CNPJ válido"}</span>
                    )}
                  </div>
                  {usuarioExiste === true && (
                    <div className="md:col-span-2 flex items-end pb-2 gap-2 text-blue-600 font-medium text-sm">
                      <CheckCircle2 className="h-5 w-5" /> Usuário Identificado
                    </div>
                  )}
                </div>

                {usuarioExiste === false && (
                  <div className="pt-4 border-t space-y-4 animate-in fade-in duration-500">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium">{rTipo === "PJ" ? "Nome Fantasia" : "Nome"}</label>
                        <Input value={nomeFantasia} onChange={(e) => setNomeFantasia(e.target.value)} />
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Telefone</label>
                        <Input
                          value={telefone}
                          onChange={(e) => {
                            const digits = onlyDigits(e.target.value || "").slice(0, 10);
                            setTelefone(digits);
                            if (telefoneWarn) setTelefoneWarn(null);
                          }}
                          onBeforeInput={(e) => {
                            const data = (e as any).nativeEvent?.data ?? "";
                            if (data && /\D/.test(data)) {
                              e.preventDefault();
                              setTelefoneWarn("Digite apenas números");
                            }
                          }}
                          onPaste={(e) => {
                            const text = e.clipboardData.getData("text") || "";
                            const digits = onlyDigits(text);
                            if (digits.length !== text.length) {
                              e.preventDefault();
                              setTelefoneWarn("Digite apenas números");
                              setTelefone(digits.slice(0, 10));
                            }
                          }}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={10}
                          placeholder="(00) 0000-0000"
                        />
                        {telefoneWarn && <span className="text-xs text-red-600">{telefoneWarn}</span>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Celular</label>
                        <Input
                          value={celular}
                          onChange={(e) => {
                            const digits = onlyDigits(e.target.value || "").slice(0, 11);
                            setCelular(digits);

                            if (digits.length >= 3 && digits.charAt(2) !== "9") {
                              setCelularWarn("Celular deve iniciar com 9");
                            } else {
                              setCelularWarn(null);
                            }
                          }}
                          onBeforeInput={(e) => {
                            const data = (e as any).nativeEvent?.data ?? "";
                            if (data && /\D/.test(data)) {
                              e.preventDefault();
                              setCelularWarn("Digite apenas números");
                            }
                          }}
                          onPaste={(e) => {
                            const text = e.clipboardData.getData("text") || "";
                            const digits = onlyDigits(text);
                            if (digits.length !== text.length) {
                              e.preventDefault();
                              setCelularWarn("Digite apenas números");
                              const capped = digits.slice(0, 11);
                              setCelular(capped);
                              if (capped.length >= 3 && capped.charAt(2) !== "9") {
                                setCelularWarn("Celular deve iniciar com 9");
                              }
                            }
                          }}
                          inputMode="numeric"
                          pattern="[0-9]*"
                          maxLength={11}
                          placeholder="(00) 00000-0000"
                        />
                        {celularWarn && <span className="text-xs text-red-600">{celularWarn}</span>}
                      </div>
                      <div className="space-y-2">
                        <label className="text-sm font-medium">Comprovante</label>
                        <Input type="file" onChange={(e) => setComprovante(e.target.files?.[0] || null)} />
                      </div>

                    </div>
                    <h4 className="font-semibold text-sm">Endereço do Requerente</h4>
                    <EnderecoFormulario
                      endereco={enderecoRequerente}
                      prefixoId="req"
                      estadosCidades={estadosCidades}
                      mostrarValidacao={false}
                      onEnderecoChange={(field: string, value: string) =>
                        setEnderecoRequerente((prev) => ({ ...prev, [field]: value }))
                      }
                      setIdDaCidade={() => { }}
                    />
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <CalendarIcon className="h-5 w-5" />
                  <CardTitle>Período</CardTitle>
                </div>
                <CardDescription>Informe a data de início.</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-1 gap-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium flex items-center gap-2">
                      Data de início <span className="text-red-500">*</span>
                    </label>
                    <Input required type="date" value={dataInicio} onChange={(e) => setDataInicio(e.target.value)} />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <MapPin className="h-5 w-5" />
                  <CardTitle>Endereço do Local e Coordenadas Geográficas (SIRGAS 2000)</CardTitle>
                </div>
                <CardDescription>Informe o endereço do local da fiscalização e, se desejar, as coordenadas.</CardDescription>
              </CardHeader>
              <CardContent>
                <EnderecoFormulario
                  endereco={enderecoLocal}
                  prefixoId="emp"
                  estadosCidades={estadosCidades}
                  mostrarValidacao={mostrarValidacao}
                  onEnderecoChange={(field: string, value: string) =>
                    setEnderecoLocal((prev) => ({ ...prev, [field]: value }))
                  }
                  setIdDaCidade={() => { }}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">Latitude <span className="text-red-500">*</span></label>
                    <Input
                      step="any"
                      type="number"
                      required
                      value={latitude}
                      onChange={(e) => setLatitude(e.target.value)}
                      placeholder="Ex.: -12.345678"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="block text-sm font-medium">Longitude <span className="text-red-500">*</span></label>
                    <Input
                      step="any"
                      type="number"
                      required
                      value={longitude}
                      onChange={(e) => setLongitude(e.target.value)}
                      placeholder="Ex.: -38.765432"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Justificativa <span className="text-red-500">*</span>
                </CardTitle>
                <CardDescription>
                  Explique o motivo da fiscalização e informações relevantes para o caso.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <TipTapEditor
                  value={justificativa}
                  onChange={setJustificativa}
                  required={true}
                />
              </CardContent>
            </Card>
          </div>
          <div className="flex gap-2 mt-6">
            <Button type="submit" disabled={saving}>
              {saving ? "Criando..." : "Criar Fiscalização"}
            </Button>
            <Button type="button" variant="secondary" onClick={() => router.back()}>Cancelar</Button>
          </div>
        </form>
      </div>
    </div >
  );
}

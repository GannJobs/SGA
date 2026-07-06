"use client";

import { useEffect, useRef, useState, FC, ChangeEvent, FormEvent } from "react";
import { Leaf, Lock, Mail, User, Phone, MapPin, Calendar, Building, FileText, Globe } from "lucide-react";
import type { LucideProps } from "lucide-react";
import { useRouter } from "next/navigation";
import { AuthService } from "@/services/AuthService";

interface FormFieldProps {
  id: string;
  label: string;
  type: string;
  placeholder: string;
  value?: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  Icon: FC<LucideProps>;
  required?: boolean;
  className?: string;
}

const FormField: FC<FormFieldProps> = ({ id, label, Icon, className = "", type, value, ...props }) => {
  const isFileInput = type === "file";

  return (
    <div className={className}>
      <label htmlFor={id} className="text-sm font-medium text-gray-700">{label}</label>
      <div className="relative mt-1">
        <Icon className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          id={id}
          name={id}
          type={type}
          className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-800"
          {...(!isFileInput ? { value: value ?? "" } : {})}
          {...props}
        />
      </div>
    </div>
  );
};

const initialFormData = {
  userType: "fisica",
  companyType: "1",
  name: "",
  email: "",
  confirmEmail: "",
  password: "",
  confirmPassword: "",
  phone: "",
  state: "",
  city: "",
  street: "",
  neighborhood: "",
  number: "",
  complement: "",
  cpf: "",
  birthdate: "",
  cnpj: "",
  cnpjProof: null,
  fantasyName: "",
};

export default function ExternalAccessRegister() {
  const [formData, setFormData] = useState(initialFormData);
  const [message, setMessage] = useState<{ type: 'error' | 'success', text: string } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const messageRef = useRef<HTMLDivElement | null>(null);
  const router = useRouter();
  const authService = new AuthService();

  useEffect(() => {
    if (message?.type === "error") {
      messageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [message]);

  const onlyDigits = (s: string) => s.replace(/\D/g, "");

  const formatCPF = (value: string): string => {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 3) return digits;
    if (digits.length <= 6) return `${digits.slice(0, 3)}.${digits.slice(3)}`;
    if (digits.length <= 9) return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6)}`;
    return `${digits.slice(0, 3)}.${digits.slice(3, 6)}.${digits.slice(6, 9)}-${digits.slice(9)}`;
  };

  const formatCNPJ = (value: string): string => {
    const digits = onlyDigits(value).slice(0, 14);
    if (digits.length <= 2) return digits;
    if (digits.length <= 5) return `${digits.slice(0, 2)}.${digits.slice(2)}`;
    if (digits.length <= 8) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5)}`;
    if (digits.length <= 12) return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8)}`;
    return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`;
  };

  const formatPhone = (value: string): string => {
    const digits = onlyDigits(value).slice(0, 11);
    if (digits.length <= 2) return digits;
    if (digits.length <= 6) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
    if (digits.length <= 10) return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`;
    return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
  };

  const normalizeEmail = (value: string): string => value.replace(/\s/g, "").toLowerCase();

  const isValidEmail = (value: string): boolean => {
    const email = normalizeEmail(value);
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const isValidPhone = (value: string): boolean => {
    const digits = onlyDigits(value);
    return digits.length === 10 || digits.length === 11;
  };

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
      if (!digits) return { valid: false, error: "CNPJ é obrigatório" };
      if (!/^\d{14}$/.test(digits)) return { valid: false, error: "CNPJ deve ter 14 dígitos" };
      if (!isValidCNPJ(digits)) return { valid: false, error: "CNPJ inválido" };
      return { valid: true, error: null };
    }
    return { valid: false, error: "Tipo inválido" };
  };

  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, files } = e.target;
    let formattedValue = value;

    if (type !== "file") {
      if (name === "cpf") formattedValue = formatCPF(value);
      if (name === "cnpj") formattedValue = formatCNPJ(value);
      if (name === "phone") formattedValue = formatPhone(value);
      if (name === "email" || name === "confirmEmail") formattedValue = normalizeEmail(value);
    }

    setFormData(prev => ({
      ...prev,
      [name]: type === 'file' ? (files ? files[0] : null) : formattedValue,
    }));
  };

  const handleUserTypeChange = (type: 'fisica' | 'juridica') => {
    setFormData(prev => ({ ...prev, userType: type, companyType: type === 'juridica' ? prev.companyType : "1" }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setIsSubmitting(true);

    try {
      if (formData.password !== formData.confirmPassword) {
        setMessage({ type: 'error', text: "As senhas não coincidem!" });
        return;
      }
      if (formData.email !== formData.confirmEmail) {
        setMessage({ type: 'error', text: "A confirmação de e-mail não coincide!" });
        return;
      }

      if (!isValidEmail(formData.email)) {
        setMessage({ type: 'error', text: "E-mail inválido." });
        return;
      }
      if (!isValidPhone(formData.phone)) {
        setMessage({ type: 'error', text: "Telefone inválido. Use DDD + número." });
        return;
      }

      if (formData.userType === "fisica") {
        const cpfValidation = validateDocumento(formData.cpf, "PF");
        if (!cpfValidation.valid) {
          setMessage({ type: "error", text: cpfValidation.error || "CPF inválido" });
          return;
        }
      }

      if (formData.userType === "juridica") {
        const cnpjValidation = validateDocumento(formData.cnpj, "PJ");
        if (!cnpjValidation.valid) {
          setMessage({ type: "error", text: cnpjValidation.error || "CNPJ inválido" });
          return;
        }
        if (!["1", "2"].includes(formData.companyType)) {
          setMessage({ type: "error", text: "Selecione o tipo da empresa: Matriz ou Filial." });
          return;
        }
      }

      const formdataBack = new FormData();
      formdataBack.append('zipCode', "45836000");
      formdataBack.append('name', formData.name);
      formdataBack.append('email', normalizeEmail(formData.email));
      formdataBack.append('password', formData.password);
      formdataBack.append('phone', onlyDigits(formData.phone));
      formdataBack.append('state', formData.state);
      formdataBack.append('city', formData.city);
      formdataBack.append('street', formData.street);
      formdataBack.append('neighborhood', formData.neighborhood);
      formdataBack.append('number', formData.number);
      formdataBack.append('complement', formData.complement);
      formdataBack.append('userType', formData.userType);
      if (formData.userType === 'fisica') {
        formdataBack.append('cpf', formData.cpf.replace(/\D/g, ''));
        formdataBack.append('birthdate', formData.birthdate);
      } else {
        formdataBack.append('cnpj', formData.cnpj.replace(/\D/g, ''));
        formdataBack.append('fantasyName', formData.fantasyName);
        formdataBack.append('tipo', formData.companyType);
        if (formData.cnpjProof) {
          formdataBack.append('cnpjProof', formData.cnpjProof);
        }
      }

      const response = await authService.externalAcess(formdataBack);
      const success =
        response === "ok" ||
        response?.message === "ok" ||
        (Array.isArray(response?.message) && response.message[0] === "ok") ||
        (Array.isArray(response) && response[0] === "ok");

      if (!success) {
        setMessage({ type: 'error', text: "Não foi possível concluir o cadastro." });
        return;
      }

      setMessage({ type: 'success', text: "Cadastro realizado com sucesso!" });
      router.push('/login');
    } catch (error: any) {
      const data = error?.response?.data;
      const errorMessage =
        data?.message ||
        data?.Mensagem ||
        (Array.isArray(data) ? data[0] : null) ||
        (typeof data === "string" ? data : null) ||
        "Erro ao enviar os dados. Tente novamente.";
      setMessage({ type: 'error', text: errorMessage });
    } finally {
      setIsSubmitting(false);
    }
  };

  const { userType } = formData;

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-emerald-50 to-green-50 p-6">
      <div className="w-full max-w-4xl bg-white/90 backdrop-blur-lg shadow-xl rounded-2xl p-8">
        <header className="flex flex-col items-center mb-8">
          <div className="w-16 h-16 bg-gradient-to-br from-emerald-600 to-green-700 rounded-2xl flex items-center justify-center shadow-lg">
            <Leaf className="w-8 h-8 text-white" />
          </div>
          <h2 className="mt-4 text-2xl font-bold text-gray-900">Criar Conta de Acesso Externo</h2>
          <p className="text-sm text-gray-600">Preencha os dados abaixo para se cadastrar</p>
        </header>

        <div className="flex justify-center mb-6 space-x-4">
          {(['fisica', 'juridica'] as const).map(type => (
            <button
              key={type}
              type="button"
              onClick={() => handleUserTypeChange(type)}
              className={`py-2 px-4 rounded-xl font-medium transition-colors ${userType === type
                ? "bg-emerald-600 text-white shadow-md"
                : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                }`}
            >
              Pessoa {type.charAt(0).toUpperCase() + type.slice(1)}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {message && (
            <div ref={messageRef} className={`p-3 rounded-xl text-center font-medium border ${message.type === 'error'
              ? 'bg-red-100 text-red-700 border-red-200'
              : 'bg-green-100 text-green-700 border-green-200'
              }`}>
              {message.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {userType === 'fisica' ? (
              <>
                <FormField id="cpf" label="CPF" Icon={User} type="text" placeholder="000.000.000-00" value={formData.cpf} onChange={handleChange} required />
                <FormField id="birthdate" label="Data de Nascimento" Icon={Calendar} type="date" placeholder="" value={formData.birthdate} onChange={handleChange} required />
              </>
            ) : (
              <>
                <FormField id="cnpj" label="CNPJ" Icon={Building} type="text" placeholder="00.000.000/0000-00" value={formData.cnpj} onChange={handleChange} required />
                <div>
                  <label htmlFor="companyType" className="text-sm font-medium text-gray-700">Tipo da Empresa</label>
                  <div className="relative mt-1">
                    <Building className="w-5 h-5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <select
                      id="companyType"
                      name="companyType"
                      value={formData.companyType}
                      onChange={(e) => setFormData(prev => ({ ...prev, companyType: e.target.value }))}
                      className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent text-gray-800 bg-white"
                      required
                    >
                      <option value="1">Matriz</option>
                      <option value="2">Filial</option>
                    </select>
                  </div>
                </div>
                <FormField id="fantasyName" label="Nome Fantasia" Icon={Building} type="text" placeholder="Nome da sua empresa" value={formData.fantasyName} onChange={handleChange} required />
                <FormField id="cnpjProof" label="Comprovante de CNPJ" Icon={FileText} type="file" placeholder="" onChange={handleChange} required className="md:col-span-2" />
              </>
            )}

            <FormField id="name" label={`Nome ${userType === 'juridica' ? 'da Empresa' : 'Completo'}`} Icon={User} type="text" placeholder="Digite o nome" value={formData.name} onChange={handleChange} required className="md:col-span-2" />
            <FormField id="email" label="E-mail" Icon={Mail} type="email" placeholder="seu@email.com" value={formData.email} onChange={handleChange} required />
            <FormField id="confirmEmail" label="Confirme o E-mail" Icon={Mail} type="email" placeholder="seu@email.com" value={formData.confirmEmail} onChange={handleChange} required />
            <FormField id="password" label="Senha" Icon={Lock} type="password" placeholder="Crie uma senha forte" value={formData.password} onChange={handleChange} required />
            <FormField id="confirmPassword" label="Confirme a Senha" Icon={Lock} type="password" placeholder="Repita a senha" value={formData.confirmPassword} onChange={handleChange} required />
            <FormField id="phone" label="Telefone (com DDD)" Icon={Phone} type="tel" placeholder="(xx) xxxxx-xxxx" value={formData.phone} onChange={handleChange} required className="md:col-span-2" />
            <FormField id="state" label="Estado" Icon={Globe} type="text" placeholder="Ex: BA" value={formData.state} onChange={handleChange} required />
            <FormField id="city" label="Cidade" Icon={MapPin} type="text" placeholder="Ex: Itabuna" value={formData.city} onChange={handleChange} required />
            <FormField id="street" label="Logradouro" Icon={MapPin} type="text" placeholder="Rua, Avenida, etc." value={formData.street} onChange={handleChange} required />
            <FormField id="neighborhood" label="Bairro" Icon={MapPin} type="text" placeholder="Ex: Centro" value={formData.neighborhood} onChange={handleChange} required />
            <FormField id="number" label="Número" Icon={MapPin} type="text" placeholder="Ex: 123" value={formData.number} onChange={handleChange} required />
            <FormField id="complement" label="Complemento" Icon={MapPin} type="text" placeholder="Apto, Bloco, etc." value={formData.complement} onChange={handleChange} />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-gradient-to-r from-emerald-600 to-green-700 text-white font-semibold rounded-xl shadow-md hover:shadow-lg hover:opacity-95 transition-all disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSubmitting ? "Cadastrando..." : "Cadastrar"}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-600">
            Já tem uma conta?{" "}
            <a href="/login" className="text-emerald-700 font-medium hover:underline">
              Faça login
            </a>
          </p>
        </div>
      </div>
    </div>
  );
}
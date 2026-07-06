import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ContatoService, IContato } from '@/services/ContatoService';

interface ContatoProps {
  licencaId: string;
}

export default function Contato({ licencaId }: ContatoProps) {
  const [contatos, setContatos] = useState<IContato[]>([]);
  const [loading, setLoading] = useState(true);
  const contatoService = new ContatoService();

  useEffect(() => {
    const loadContatos = async () => {
      setLoading(true);
      try {
        const contatosApi = await contatoService.getContatosByLicenciamento(licencaId);
        setContatos(contatosApi);
      } catch (error) {
        console.error('Erro ao carregar contatos:', error);
      } finally {
        setLoading(false);
      }
    };

    if (licencaId) {
      loadContatos();
    }
  }, [licencaId]);

  const formatCpfCnpj = (cpf: string, cnpj: string | null): string => {
    if (cpf) return cpf;
    if (cnpj) return cnpj;
    return 'Não informado';
  };

  const formatNome = (contato: IContato): string => {
    const { first_name, last_name } = contato.usuario.usuario_sistema;
    return `${first_name} ${last_name}`.trim();
  };

  const getTipoLabel = (tipo: number): string => {
    return tipo === 1 ? 'Requerente' : 'Procurador';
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
        <CardDescription>Requerentes e procuradores associados a este licenciamento.</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto border rounded-lg">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-800">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">CPF/CNPJ</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Nome</th>
                <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Tipo</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-900 divide-y divide-gray-200 dark:divide-gray-700">
              {contatos.map((contato) => (
                <tr key={contato.id}>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatCpfCnpj(contato.usuario.cpf, contato.usuario.cnpj)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap text-sm text-gray-900 dark:text-gray-100">
                    {formatNome(contato)}
                  </td>
                  <td className="px-4 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                      contato.tipo === 1
                        ? 'bg-blue-100 text-blue-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}>
                      {getTipoLabel(contato.tipo)}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {contatos.length === 0 && !loading && (
          <div className="text-center py-12 text-gray-500 dark:text-gray-400 border rounded-lg mt-4">
            <p className="font-medium">Nenhum contato encontrado.</p>
            <p className="text-sm">Não há requerentes ou procuradores associados a este processo.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
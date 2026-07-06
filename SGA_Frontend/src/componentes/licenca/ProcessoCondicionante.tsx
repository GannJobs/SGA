

import CondicionantesComponent from '@/componentes/Condicionantes';

export default function ProcessoCondicionante({ licencaId }: { licencaId: string }) {
  return <CondicionantesComponent processoId={licencaId} tipo={1} />;
}
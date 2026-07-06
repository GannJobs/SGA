
import Documentacao from '@/componentes/licenca/ProcessoDocumentacao';
import { useParams } from "next/navigation";

export default function LicencaDetailPage() {
  const { id } = useParams();

  return (
    <div className="container mx-auto p-6 space-y-6">
      <Documentacao licencaId={id?.toString() ?? ''}  />
    </div>
  );
}
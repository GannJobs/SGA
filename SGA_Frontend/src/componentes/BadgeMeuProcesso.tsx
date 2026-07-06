import { Badge } from "@/components/ui/badge";
import { UserCheck } from "lucide-react";

interface Props {
  isMeu?: number | boolean;
  className?: string;
}

export function BadgeMeuProcesso({ isMeu, className = "" }: Props) {
  if (!isMeu) return null;

  return (
    <Badge
      variant="secondary"
      className={`flex items-center gap-1 w-fit border-amber-200 bg-amber-50 text-amber-800 ${className}`}
      title="Você participa deste processo como requerente ou procurador"
    >
      <UserCheck className="h-3 w-3" />
      Como requerente
    </Badge>
  );
}

"use client";

import { EnderecoFormulario } from "./EnderecoFormulario";

type Props = {
  endereco: any;
  onEnderecoChange: (field: string, value: string) => void;
};

export function EnderecoRequerenteFormulario({ endereco, onEnderecoChange }: Props) {
  return (
    <EnderecoFormulario
      titulo="Endereço do Requerente"
      endereco={endereco}
      onEnderecoChange={onEnderecoChange}
      estadosCidades={null}
      prefixoId="req"
      mostrarValidacao={true}
    />
  );
}


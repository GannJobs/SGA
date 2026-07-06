
export function formatarData(dataString: string | null | undefined): string {
  if (!dataString) return 'Data não informada';

  const formatoDDMMYYYY = /^\d{2}\/\d{2}\/\d{4}$/;
  if (formatoDDMMYYYY.test(dataString)) {

    return dataString;
  }

  try {
    const data = new Date(dataString);
    if (isNaN(data.getTime())) {
      return dataString;
    }
    return data.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  } catch {
    return dataString;
  }
}

export function formatarDataComHora(dataString: string | null | undefined): string {
  if (!dataString) return 'Data não informada';

  const formatoDDMMYYYY = /^\d{2}\/\d{2}\/\d{4}$/;
  if (formatoDDMMYYYY.test(dataString)) {

    return dataString;
  }

  try {
    const data = new Date(dataString);
    if (isNaN(data.getTime())) {
      return dataString;
    }
    return data.toLocaleDateString('pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dataString;
  }
}

export function parseDataDDMMYYYY(dataString: string | null | undefined): Date | null {
  if (!dataString) return null;

  const formatoDDMMYYYY = /^(\d{2})\/(\d{2})\/(\d{4})$/;
  const match = dataString.match(formatoDDMMYYYY);

  if (match) {

    const dia = parseInt(match[1], 10);
    const mes = parseInt(match[2], 10) - 1;
    const ano = parseInt(match[3], 10);
    const data = new Date(ano, mes, dia);

    if (data.getDate() === dia && data.getMonth() === mes && data.getFullYear() === ano) {
      return data;
    }
  }

  try {
    const data = new Date(dataString);
    if (!isNaN(data.getTime())) {
      return data;
    }
  } catch {

  }

  return null;
}

export function formatarDataParaDDMMYYYY(data: Date | null | undefined): string {
  if (!data) return '';

  const dia = String(data.getDate()).padStart(2, '0');
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const ano = data.getFullYear();

  return `${dia}/${mes}/${ano}`;
}

export function converterDDMMYYYYParaYYYYMMDD(dataString: string | null | undefined): string {
  if (!dataString) return '';

  const data = parseDataDDMMYYYY(dataString);
  if (!data) return '';

  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');

  return `${ano}-${mes}-${dia}`;
}
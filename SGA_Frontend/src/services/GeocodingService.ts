export class GeocodingService {
  static async geocodeAddress(endereco: string, cep?: string): Promise<{ lat: number; lng: number } | null> {
    const enderecoLimpo = endereco?.trim();
    const cepLimpo = cep?.replace(/\D/g, "");

    if (!enderecoLimpo && !cepLimpo) {
      return null;
    }

    if (enderecoLimpo) {
      try {
        const response = await fetch(
          `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(enderecoLimpo)}&countrycodes=br&limit=1&addressdetails=1`,
          { headers: { 'User-Agent': 'SGA-Frontend' } }
        );

        if (!response.ok) {
          console.warn(`Nominatim retornou status ${response.status}`);
        }

        const data = await response.json();

        if (data && Array.isArray(data) && data.length > 0) {
          const lat = parseFloat(data[0].lat);
          const lng = parseFloat(data[0].lon);

          if (!isNaN(lat) && !isNaN(lng)) {
            return { lat, lng };
          } else {
            console.warn("Coordenadas inválidas na resposta:", data[0]);
          }
        } else {
          console.warn("Nenhum resultado encontrado para:", enderecoLimpo);
        }
      } catch (error) {
        console.warn("Falha ao geocodificar por endereço, tentando por CEP...", error);
      }
    }

    if (cepLimpo) {
      return this.geocodeCEP(cepLimpo);
    }

    return null;
  }

  static async geocodeCEP(cep: string): Promise<{ lat: number; lng: number } | null> {
    const cepLimpo = cep?.replace(/\D/g, "");

    if (!cepLimpo) {
      return null;
    }

    try {

      const response = await fetch(`https://brasilapi.com.br/api/cep/v2/${cepLimpo}`);
      const data = await response.json();

      if (data.location?.coordinates) {
        const lat = data.location.coordinates.latitude;
        const lng = data.location.coordinates.longitude;
        return { lat, lng };
      }
    } catch (error) {
      console.warn('BrasilAPI falhou, tentando OpenStreetMap...', error);
    }

    try {

      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&postalcode=${cepLimpo}&country=Brazil&limit=1`,
        { headers: { 'User-Agent': 'SGA-Frontend' } }
      );
      const data = await response.json();

      if (data && Array.isArray(data) && data.length > 0) {
        const lat = parseFloat(data[0].lat);
        const lng = parseFloat(data[0].lon);
        if (!isNaN(lat) && !isNaN(lng)) {
          return { lat, lng };
        }
      }
    } catch (error) {
      console.error('Erro na geocodificação via Nominatim:', error);
    }

    return null;
  }
}
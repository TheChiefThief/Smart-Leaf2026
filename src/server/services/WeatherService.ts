export interface RegionalWeather {
  temperatureC: number;
  humidityPct: number;
  precipitationProbPct: number;
  rainMmToday: number;
  tip: string;
}

const REGION_COORDS: Record<string, { lat: number; lon: number }> = {
  NOA: { lat: -26.8083, lon: -65.2176 }, // San Miguel de Tucumán
  LITORAL: { lat: -27.4692, lon: -58.8306 }, // Corrientes
  CENTRO: { lat: -31.4201, lon: -64.1888 }, // Córdoba
  CUYO: { lat: -32.8895, lon: -68.8458 }, // Mendoza
  PATAGONIA: { lat: -38.9516, lon: -68.0591 }, // Neuquén
};

export function buildGardeningWeatherTip(data: {
  temperatureC: number;
  humidityPct: number;
  precipitationProbPct: number;
  rainMmToday: number;
}): string {
  if (data.rainMmToday >= 2 || data.precipitationProbPct >= 70) {
    return "Probabilidad alta de lluvia hoy: revisá la tierra de macetas al aire libre antes de regar para evitar encharcamientos.";
  }
  if (data.temperatureC >= 32) {
    return "Calor intenso hoy: regá preferentemente al atardecer o muy temprano en la mañana y protegé hojas tiernas del sol de siesta.";
  }
  if (data.temperatureC <= 8) {
    return "Jornada fresca o fría: reducí la frecuencia de riego y resguardá especies sensibles a heladas por la noche.";
  }
  if (data.humidityPct <= 35) {
    return "Ambiente seco: controlá la humedad del sustrato en macetas pequeñas y agrupá tus plantas de interior.";
  }
  return "Condiciones climáticas estables: momento ideal para revisar el sustrato con el dedo y mantener el riego habitual.";
}

export async function getRegionalWeather(
  regionClimatica: string
): Promise<RegionalWeather | null> {
  const coords = REGION_COORDS[regionClimatica] ?? REGION_COORDS.NOA;
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
    `&current=temperature_2m,relative_humidity_2m&daily=precipitation_probability_max,precipitation_sum` +
    `&timezone=America%2FArgentina%2FBuenos_Aires&forecast_days=1`;

  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
      next: { revalidate: 1800 },
    });
    if (!res.ok) return null;

    const json = (await res.json()) as {
      current?: { temperature_2m?: number; relative_humidity_2m?: number };
      daily?: {
        precipitation_probability_max?: number[];
        precipitation_sum?: number[];
      };
    };

    const temperatureC = Math.round(json.current?.temperature_2m ?? 22);
    const humidityPct = Math.round(json.current?.relative_humidity_2m ?? 55);
    const precipitationProbPct = Math.round(
      json.daily?.precipitation_probability_max?.[0] ?? 0
    );
    const rainMmToday = Number((json.daily?.precipitation_sum?.[0] ?? 0).toFixed(1));

    return {
      temperatureC,
      humidityPct,
      precipitationProbPct,
      rainMmToday,
      tip: buildGardeningWeatherTip({
        temperatureC,
        humidityPct,
        precipitationProbPct,
        rainMmToday,
      }),
    };
  } catch {
    return null;
  }
}

import { afterEach, describe, expect, it, vi } from "vitest";
import { ServiceError } from "@/server/services/ServiceError";
import { handleServiceError } from "@/server/services/httpError";
import {
  buildGardeningWeatherTip,
  getRegionalWeather,
} from "@/server/services/WeatherService";

describe("WeatherService — Consejos climáticos y cliente Open-Meteo", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("buildGardeningWeatherTip cubre lluvia, calor extremo, frío, ambiente seco y clima estable", () => {
    expect(
      buildGardeningWeatherTip({
        temperatureC: 24,
        humidityPct: 80,
        precipitationProbPct: 85,
        rainMmToday: 6,
      })
    ).toContain("lluvia");

    expect(
      buildGardeningWeatherTip({
        temperatureC: 35,
        humidityPct: 45,
        precipitationProbPct: 10,
        rainMmToday: 0,
      })
    ).toContain("Calor intenso");

    expect(
      buildGardeningWeatherTip({
        temperatureC: 5,
        humidityPct: 60,
        precipitationProbPct: 0,
        rainMmToday: 0,
      })
    ).toContain("fría");

    expect(
      buildGardeningWeatherTip({
        temperatureC: 21,
        humidityPct: 30,
        precipitationProbPct: 0,
        rainMmToday: 0,
      })
    ).toContain("Ambiente seco");

    expect(
      buildGardeningWeatherTip({
        temperatureC: 22,
        humidityPct: 55,
        precipitationProbPct: 15,
        rainMmToday: 0,
      })
    ).toContain("estables");
  });

  it("getRegionalWeather parsea respuesta válida de Open-Meteo y degrada a null ante error HTTP o red", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          current: { temperature_2m: 28.6, relative_humidity_2m: 62.3 },
          daily: {
            precipitation_probability_max: [19.8],
            precipitation_sum: [0.24],
          },
        }),
      })
    );

    const weather = await getRegionalWeather("NOA");
    expect(weather).toEqual({
      temperatureC: 29,
      humidityPct: 62,
      precipitationProbPct: 20,
      rainMmToday: 0.2,
      tip: expect.stringContaining("estables"),
    });

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 500 })
    );
    expect(await getRegionalWeather("CUYO")).toBeNull();

    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new Error("Network down"))
    );
    expect(await getRegionalWeather("PATAGONIA")).toBeNull();
  });
});

describe("ServiceError y handleServiceError", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("retorna status y mensaje exactos para ServiceError controlado", async () => {
    const res = handleServiceError(
      new ServiceError("No podés visitar esta huerta.", 403),
      "Error genérico"
    );
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({
      message: "No podés visitar esta huerta.",
    });
  });

  it("oculta detalles internos en errores inesperados devolviendo HTTP 500", async () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    const res = handleServiceError(
      new Error("SQLite internal path /secret/db"),
      "Error interno controlado."
    );
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({
      message: "Error interno controlado.",
    });
    expect(consoleSpy).toHaveBeenCalledTimes(1);
  });
});

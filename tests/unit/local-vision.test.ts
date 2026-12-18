import { describe, expect, it } from "vitest";
import { analyzeLeafPixels, rgbToHsv } from "@/lib/vision/localLeafAnalyzer";

function makeSolidBuffer(
  width: number,
  height: number,
  rgbaFn: (index: number, total: number) => [number, number, number, number]
): Uint8ClampedArray {
  const total = width * height;
  const buf = new Uint8ClampedArray(total * 4);
  for (let i = 0; i < total; i++) {
    const [r, g, b, a] = rgbaFn(i, total);
    buf[i * 4] = r;
    buf[i * 4 + 1] = g;
    buf[i * 4 + 2] = b;
    buf[i * 4 + 3] = a;
  }
  return buf;
}

describe("Visión Local — Analizador cromático HSV en Canvas", () => {
  it("rgbToHsv convierte rojo, verde y amarillo a grados H correctos", () => {
    const green = rgbToHsv(34, 139, 34);
    expect(green.h).toBe(120);
    expect(green.s).toBeGreaterThan(0.7);

    const yellow = rgbToHsv(240, 220, 40);
    expect(yellow.h).toBeGreaterThanOrEqual(45);
    expect(yellow.h).toBeLessThanOrEqual(60);
  });

  it("identifica una hoja mayormente verde como SALUDABLE", () => {
    const buf = makeSolidBuffer(40, 40, () => [46, 139, 60, 255]);
    const res = analyzeLeafPixels(buf, 40, 40);

    expect(res.estadoSalud).toBe("SALUDABLE");
    expect(res.sintomaSugerido).toBeNull();
    expect(res.metrics.greenPct).toBeGreaterThanOrEqual(90);
    expect(res.confianza).toBeGreaterThanOrEqual(0.8);
  });

  it("identifica clorosis amarilla significativa como HOJAS_AMARILLAS", () => {
    const buf = makeSolidBuffer(40, 40, (i, total) =>
      i < total * 0.6 ? [230, 210, 40, 255] : [45, 135, 55, 255]
    );
    const res = analyzeLeafPixels(buf, 40, 40);

    expect(res.sintomaSugerido).toBe("HOJAS_AMARILLAS");
    expect(res.estadoSalud).toBe("ENFERMA");
    expect(res.metrics.yellowPct).toBeGreaterThanOrEqual(55);
  });

  it("identifica follaje marrón/seco como PUNTAS_MARRONES", () => {
    const buf = makeSolidBuffer(40, 40, (i, total) =>
      i < total * 0.4 ? [115, 75, 42, 255] : [45, 135, 55, 255]
    );
    const res = analyzeLeafPixels(buf, 40, 40);

    expect(res.sintomaSugerido).toBe("PUNTAS_MARRONES");
    expect(["ATENCION", "ENFERMA"]).toContain(res.estadoSalud);
  });

  it("detecta manchas blancas sobre vegetación como MANCHAS_BLANCAS y advierte si no hay vegetación", () => {
    const mildew = makeSolidBuffer(40, 40, (i, total) =>
      i < total * 0.2 ? [245, 245, 245, 255] : [40, 140, 55, 255]
    );
    const mildewRes = analyzeLeafPixels(mildew, 40, 40);
    expect(mildewRes.sintomaSugerido).toBe("MANCHAS_BLANCAS");

    const blueSky = makeSolidBuffer(40, 40, () => [30, 100, 220, 255]);
    const skyRes = analyzeLeafPixels(blueSky, 40, 40);
    expect(skyRes.confianza).toBeLessThan(0.5);
    expect(skyRes.metrics.vegetationPct).toBeLessThan(8);
  });
});

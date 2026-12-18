import { describe, expect, it } from "vitest";
import { CatalogService } from "@/server/services/CatalogService";

const catalog = new CatalogService();

describe("CatalogService - Catálogo botánico (+1.000 especies)", () => {
  it("contiene al menos 1.000 especies reales sembradas en SQLite", async () => {
    const res = await catalog.searchSpecies({
      soloCompatibles: false,
      page: 1,
      pageSize: 20,
    });

    expect(res.total).toBeGreaterThanOrEqual(1000);
    expect(res.items.length).toBe(20);
    expect(res.totalPages).toBeGreaterThanOrEqual(50);
    expect(res.categories.length).toBeGreaterThanOrEqual(3);
  });

  it("permite buscar por nombre común o científico sin superponer páginas", async () => {
    const byCommon = await catalog.searchSpecies({
      q: "Burrito",
      soloCompatibles: false,
    });
    expect(byCommon.items.some((s) => s.nombreComun === "Burrito")).toBe(true);

    const byScientific = await catalog.searchSpecies({
      q: "Aloysia",
      soloCompatibles: false,
    });
    expect(byScientific.items.some((s) => s.nombreCientifico.includes("Aloysia"))).toBe(true);

    const page1 = await catalog.searchSpecies({ soloCompatibles: false, page: 1, pageSize: 15 });
    const page2 = await catalog.searchSpecies({ soloCompatibles: false, page: 2, pageSize: 15 });
    const ids1 = new Set(page1.items.map((i) => i.id));
    expect(page2.items.every((i) => !ids1.has(i.id))).toBe(true);
  });

  it("filtra correctamente solo especies autóctonas", async () => {
    const res = await catalog.searchSpecies({
      soloCompatibles: false,
      soloAutoctonas: true,
      page: 1,
      pageSize: 30,
    });

    expect(res.total).toBeGreaterThan(10);
    expect(res.items.every((s) => s.esAutoctona === true)).toBe(true);
  });

  it("filtra por compatibilidad con región, vivienda y nivel de sol", async () => {
    const res = await catalog.searchSpecies({
      soloCompatibles: true,
      page: 1,
      pageSize: 30,
      userProfile: {
        regionClimatica: "NOA",
        tipoVivienda: "DEPARTAMENTO_INTERIOR",
        nivelSol: "BAJO",
        priorizarAutoctonas: true,
      },
    });

    expect(res.total).toBeGreaterThan(0);
    expect(
      res.items.every(
        (s) =>
          s.aptoDepartamento === true &&
          s.solRequerido === "BAJO" &&
          s.regionesCompatibles.includes("NOA")
      )
    ).toBe(true);
  });
});

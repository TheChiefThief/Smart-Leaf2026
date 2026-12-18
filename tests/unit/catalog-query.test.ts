import { describe, expect, it } from "vitest";
import {
  buildSpeciesWhereClause,
  clampPagination,
} from "@/server/domain/catalogQuery";

describe("Dominio — Paginación y filtros del catálogo", () => {
  it("clampPagination normaliza límites negativos, cero, decimales y máximos", () => {
    expect(clampPagination()).toEqual({ page: 1, pageSize: 24, skip: 0 });
    expect(clampPagination(-3, 0)).toEqual({ page: 1, pageSize: 1, skip: 0 });
    expect(clampPagination(2.9, 120)).toEqual({
      page: 2,
      pageSize: 50,
      skip: 50,
    });
    expect(clampPagination(3, 20)).toEqual({ page: 3, pageSize: 20, skip: 40 });
  });

  it("buildSpeciesWhereClause devuelve objeto vacío sin filtros", () => {
    expect(buildSpeciesWhereClause({})).toEqual({});
    expect(
      buildSpeciesWhereClause({ q: "   ", categoria: "TODAS", soloAutoctonas: false })
    ).toEqual({});
  });

  it("buildSpeciesWhereClause arma OR de búsqueda, categoría y flag autóctona sin mode unsupported", () => {
    const where = buildSpeciesWhereClause({
      q: "Burrito",
      categoria: "Aromática",
      soloAutoctonas: true,
    });

    expect(where).toEqual({
      AND: [
        {
          OR: [
            { nombreComun: { contains: "Burrito" } },
            { nombreCientifico: { contains: "Burrito" } },
            { descripcion: { contains: "Burrito" } },
          ],
        },
        { categoria: "Aromática" },
        { esAutoctona: true },
      ],
    });
  });

  it("buildSpeciesWhereClause aplica reglas de vivienda, región y sol en modo compatible", () => {
    const deptBajo = buildSpeciesWhereClause({
      soloCompatibles: true,
      userProfile: {
        regionClimatica: "CUYO",
        tipoVivienda: "DEPARTAMENTO_INTERIOR",
        nivelSol: "BAJO",
      },
    });
    expect(deptBajo).toEqual({
      AND: [
        { regionesCompatibles: { contains: "CUYO" } },
        { aptoDepartamento: true },
        { solRequerido: "BAJO" },
      ],
    });

    const balconMedio = buildSpeciesWhereClause({
      soloCompatibles: true,
      userProfile: {
        regionClimatica: "NOA",
        tipoVivienda: "DEPARTAMENTO_BALCON",
        nivelSol: "MEDIO",
      },
    });
    expect(balconMedio).toEqual({
      AND: [
        { regionesCompatibles: { contains: "NOA" } },
        { aptoDepartamento: true },
        { solRequerido: { in: ["BAJO", "MEDIO"] } },
      ],
    });

    const casaAlto = buildSpeciesWhereClause({
      soloCompatibles: true,
      userProfile: {
        regionClimatica: "CENTRO",
        tipoVivienda: "CASA_PATIO",
        nivelSol: "ALTO",
      },
    });
    expect(casaAlto).toEqual({
      AND: [
        { regionesCompatibles: { contains: "CENTRO" } },
        { aptoCasa: true },
      ],
    });
  });
});

import type { Prisma } from "@prisma/client";

export interface CatalogFilterUserProfile {
  regionClimatica: string;
  tipoVivienda: string;
  nivelSol: string;
}

export interface SpeciesWhereParams {
  q?: string;
  categoria?: string;
  soloAutoctonas?: boolean;
  soloCompatibles?: boolean;
  userProfile?: CatalogFilterUserProfile;
}

export function clampPagination(
  page?: number,
  pageSize?: number
): { page: number; pageSize: number; skip: number } {
  const safePage = Number.isFinite(page) ? Math.max(1, Math.floor(page!)) : 1;
  const rawSize = Number.isFinite(pageSize) ? Math.floor(pageSize!) : 24;
  const safePageSize = Math.min(50, Math.max(1, rawSize));
  return {
    page: safePage,
    pageSize: safePageSize,
    skip: (safePage - 1) * safePageSize,
  };
}

export function buildSpeciesWhereClause(
  params: SpeciesWhereParams = {}
): Prisma.EspecieWhereInput {
  const conditions: Prisma.EspecieWhereInput[] = [];

  const query = params.q?.trim();
  if (query) {
    conditions.push({
      OR: [
        { nombreComun: { contains: query } },
        { nombreCientifico: { contains: query } },
        { descripcion: { contains: query } },
      ],
    });
  }

  if (params.categoria && params.categoria !== "TODAS") {
    conditions.push({ categoria: params.categoria });
  }

  if (params.soloAutoctonas) {
    conditions.push({ esAutoctona: true });
  }

  if (params.soloCompatibles && params.userProfile) {
    const { regionClimatica, tipoVivienda, nivelSol } = params.userProfile;
    conditions.push({
      regionesCompatibles: { contains: regionClimatica },
    });

    if (tipoVivienda !== "CASA_PATIO") {
      conditions.push({ aptoDepartamento: true });
    } else {
      conditions.push({ aptoCasa: true });
    }

    if (nivelSol === "BAJO") {
      conditions.push({ solRequerido: "BAJO" });
    } else if (nivelSol === "MEDIO") {
      conditions.push({ solRequerido: { in: ["BAJO", "MEDIO"] } });
    }
  }

  return conditions.length > 0 ? { AND: conditions } : {};
}

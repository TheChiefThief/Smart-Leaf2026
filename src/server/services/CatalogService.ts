import type { Especie, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import {
  buildSpeciesWhereClause,
  clampPagination,
  type CatalogFilterUserProfile,
} from "@/server/domain/catalogQuery";

export interface CatalogUserProfile extends CatalogFilterUserProfile {
  priorizarAutoctonas?: boolean;
}

export interface SearchSpeciesParams {
  q?: string;
  categoria?: string;
  soloAutoctonas?: boolean;
  soloCompatibles?: boolean;
  page?: number;
  pageSize?: number;
  userProfile?: CatalogUserProfile;
}

export interface SearchSpeciesResult {
  items: Especie[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  categories: string[];
}

export class CatalogService {
  async searchSpecies(params: SearchSpeciesParams = {}): Promise<SearchSpeciesResult> {
    const { page, pageSize, skip } = clampPagination(params.page, params.pageSize);
    const where = buildSpeciesWhereClause(params);

    const prioritizeNative = params.userProfile?.priorizarAutoctonas ?? true;
    const orderBy: Prisma.EspecieOrderByWithRelationInput[] = prioritizeNative
      ? [{ esAutoctona: "desc" }, { nombreComun: "asc" }]
      : [{ nombreComun: "asc" }];

    const [items, total, distinctCategories] = await Promise.all([
      prisma.especie.findMany({
        where,
        orderBy,
        skip,
        take: pageSize,
      }),
      prisma.especie.count({ where }),
      prisma.especie.findMany({
        select: { categoria: true },
        distinct: ["categoria"],
        orderBy: { categoria: "asc" },
      }),
    ]);

    return {
      items,
      total,
      page,
      pageSize,
      totalPages: Math.max(1, Math.ceil(total / pageSize)),
      categories: distinctCategories.map((c) => c.categoria),
    };
  }

  async getSpeciesById(id: string): Promise<Especie | null> {
    return prisma.especie.findUnique({ where: { id } });
  }
}

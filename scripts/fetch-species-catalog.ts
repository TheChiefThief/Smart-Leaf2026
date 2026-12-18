import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { FLAGSHIP_SPECIES, type EspecieSeedItem } from "../prisma/flagship-species";

interface INatTaxon {
  id: number;
  name: string;
  rank?: string;
  preferred_common_name?: string;
  native?: boolean;
  default_photo?: {
    medium_url?: string;
    square_url?: string;
  } | null;
}

interface INatSpeciesCountResult {
  count: number;
  taxon: INatTaxon;
}

interface INatSpeciesCountsResponse {
  total_results: number;
  results: INatSpeciesCountResult[];
}

interface INatPlace {
  id: number;
  name: string;
  display_name?: string;
  admin_level?: number;
}

const INAT_BASE = "https://api.inaturalist.org/v1";
const USER_AGENT = "SmartLeaf-UTN-FRT/2.1 (academic-botanical-catalog)";
const ARGENTINA_PLACE_ID = 7190;
const PLANTAE_TAXON_ID = 47126;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson<T>(url: string, attempt = 1): Promise<T> {
  const res = await fetch(url, {
    headers: {
      "User-Agent": USER_AGENT,
      Accept: "application/json",
    },
    signal: AbortSignal.timeout(20000),
  });

  if ((res.status === 429 || res.status >= 500) && attempt <= 3) {
    const backoff = 1200 * attempt;
    console.warn(`Reintentando (${res.status}) en ${backoff}ms -> ${url}`);
    await sleep(backoff);
    return fetchJson<T>(url, attempt + 1);
  }

  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al consultar ${url}`);
  }

  return (await res.json()) as T;
}

async function resolvePlaceId(query: string, expectedFragment: string): Promise<number | null> {
  try {
    const url = `${INAT_BASE}/places/autocomplete?q=${encodeURIComponent(query)}&per_page=10`;
    const data = await fetchJson<{ results: INatPlace[] }>(url);
    const match =
      data.results.find(
        (p) =>
          (p.display_name ?? p.name).toLowerCase().includes("argentina") &&
          (p.display_name ?? p.name).toLowerCase().includes(expectedFragment.toLowerCase())
      ) ?? data.results[0];
    return match ? match.id : null;
  } catch (err) {
    console.warn(`No se pudo resolver place_id para "${query}":`, err);
    return null;
  }
}

const BINOMIAL_REGEX = /^[A-Z][a-z-]+ [a-z-]+$/;

const SUCULENTA_GENERA = new Set([
  "Opuntia", "Cereus", "Echinopsis", "Trichocereus", "Gymnocalycium", "Aloe", "Agave",
  "Sedum", "Crassula", "Echeveria", "Kalanchoe", "Portulacaria", "Haworthia", "Rhipsalis",
  "Cleistocactus", "Harrisiana", "Tephrocactus", "Austrocylindropuntia", "Maihuenia",
  "Parodia", "Rebutia", "Ferocactus", "Mammillaria", "Yucca", "Carpobrotus", "Aptenia",
  "Lampranthus", "Portulaca", "Mesembryanthemum", "Sempervivum", "Aeonium", "Sansevieria",
]);

const HUERTA_GENERA = new Set([
  "Solanum", "Capsicum", "Lactuca", "Cucurbita", "Cucumis", "Citrullus", "Brassica",
  "Allium", "Phaseolus", "Daucus", "Beta", "Fragaria", "Citrus", "Spinacia", "Raphanus",
  "Pisum", "Vicia", "Zea", "Ipomoea", "Apium", "Petroselinum", "Foeniculum", "Cynara",
  "Asparagus", "Rubus", "Persea", "Prunus", "Malus", "Pyrus", "Ficus", "Olea",
  "Vitis", "Punica", "Cydonia", "Eriobotrya", "Psidium", "Carica", "Sechium",
]);

const AROMATICA_GENERA = new Set([
  "Aloysia", "Mentha", "Ocimum", "Salvia", "Rosmarinus", "Thymus", "Origanum",
  "Lavandula", "Lippia", "Minthostachys", "Melissa", "Coriandrum", "Anethum",
  "Cymbopogon", "Pelargonium", "Tagetes", "Baccharis", "Acantholippia", "Clinopodium",
  "Hedeoma", "Artemisia", "Ruta", "Stevia", "Matricaria", "Chamaemelum", "Laurus",
]);

const HELECHO_GENERA = new Set([
  "Adiantum", "Nephrolepis", "Pteris", "Asplenium", "Polypodium", "Dryopteris",
  "Blechnum", "Pellaea", "Cheilanthes", "Equisetum", "Platycerium", "Cyathea",
  "Dicksonia", "Microgramma", "Anemia", "Doryopteris", "Lomaria", "Austroblechnum",
]);

const TREPADORA_GENERA = new Set([
  "Passiflora", "Clematis", "Bougainvillea", "Hedera", "Dolichandra", "Bignonia",
  "Campsis", "Jasminum", "Lonicera", "Parthenocissus", "Wisteria", "Thunbergia",
  "Mandevilla", "Podranea", "Pyrostegia", "Tecomaria", "Araujia", "Morrenia",
  "Tropaeolum", "Smilax", "Cissus", "Anredera",
]);

const INTERIOR_GENERA = new Set([
  "Epipremnum", "Monstera", "Philodendron", "Dracaena", "Spathiphyllum", "Calathea",
  "Goeppertia", "Begonia", "Tradescantia", "Chlorophytum", "Anthurium", "Zamioculcas",
  "Dieffenbachia", "Aglaonema", "Syngonium", "Peperomia", "Maranta", "Fittonia",
  "Pilea", "Schefflera", "Heptapleurum", "Cordyline", "Chamaedorea", "Aspidistra",
  "Saintpaulia", "Scindapsus", "Caladium",
]);

const ARBOL_GENERA = new Set([
  "Jacaranda", "Handroanthus", "Tabebuia", "Ceiba", "Prosopis", "Neltuma", "Strombocarpa",
  "Vachellia", "Acacia", "Senegalia", "Araucaria", "Eucalyptus", "Pinus", "Populus",
  "Salix", "Tipuana", "Schinus", "Erythrina", "Enterolobium", "Fraxinus", "Morus",
  "Platanus", "Quercus", "Nothofagus", "Austrocedrus", "Podocarpus", "Alnus",
  "Celtis", "Tala", "Geoffroea", "Aspidosperma", "Schinopsis", "Ziziphus", "Sarcomphalus",
  "Parkinsonia", "Cercidium", "Bauhinia", "Peltophorum", "Delonix", "Melia", "Ligustrum",
  "Ulmus", "Acer", "Betula", "Casuarina", "Grevillea", "Cupressus", "Cedrus", "Butia",
  "Syagrus", "Trithrinax", "Copernicia", "Phoenix", "Washingtonia", "Maytenus",
  "Scutia", "Lithraea", "Kageneckia", "Polylepis", "Parapiptadenia", "Anadenanthera",
  "Caesalpinia", "Erythrostemon", "Tara", "Capparis", "Cynophalla", "Patagonula",
  "Cordia", "Sapium", "Sebastiania", "Phytolacca", "Gleditsia", "Robinia", "Liquidambar",
  "Magnolia", "Lagerstroemia", "Hibiscus", "Tecoma", "Solanum",
]);

const ACUATICA_GENERA = new Set([
  "Typha", "Pontederia", "Eichhornia", "Pistia", "Nymphaea", "Hydrocotyle",
  "Juncus", "Schoenoplectus", "Cyperus", "Sagittaria", "Lemna", "Azolla", "Canna",
  "Thalia", "Zantedeschia",
]);

function capitalizeEs(text: string): string {
  const clean = text.trim();
  if (!clean) return clean;
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

function classifyTaxon(
  scientific: string,
  commonName: string,
  isNative: boolean,
  regions: string[]
): EspecieSeedItem {
  const genus = scientific.split(" ")[0];
  const lowerCommon = commonName.toLowerCase();

  let categoria = "Ornamental";
  if (SUCULENTA_GENERA.has(genus) || /cactus|tuna|cardón|aloe|suculenta|ágave|sedum/.test(lowerCommon)) {
    categoria = "Suculenta";
  } else if (HELECHO_GENERA.has(genus) || /helecho|culantrillo/.test(lowerCommon)) {
    categoria = "Helecho / Sombra";
  } else if (AROMATICA_GENERA.has(genus) || /menta|salvia|romero|tomillo|orégano|albahaca|cedrón|burrito|peperina|poleo|muña|lavanda/.test(lowerCommon)) {
    categoria = "Aromática";
  } else if (INTERIOR_GENERA.has(genus) || /potus|monstera|filodendro|begonia|anturio|espatifilo|cinta/.test(lowerCommon)) {
    categoria = "Interior";
  } else if (TREPADORA_GENERA.has(genus) || /enredadera|trepadora|pasionaria|mburucuyá|jazmín|santa rita|madreselva/.test(lowerCommon)) {
    categoria = "Trepadora";
  } else if (ACUATICA_GENERA.has(genus) || /totora|camalote|nenúfar|junco|achira/.test(lowerCommon)) {
    categoria = "Acuática";
  } else if (HUERTA_GENERA.has(genus) && genus !== "Solanum") {
    categoria = "Huerta";
  } else if (genus === "Solanum" && /tomate|papa|berenjena/.test(lowerCommon)) {
    categoria = "Huerta";
  } else if (
    ARBOL_GENERA.has(genus) ||
    /algarrobo|lapacho|jacarandá|ceibo|palo borracho|ombú|pino|eucalipto|sauce|álamo|fresno|ñire|lenga|coihue|molle|tala|espinillo|tusca|churqui|palmera|pindó|yatay|pehuén|arrayán/.test(lowerCommon)
  ) {
    categoria = "Árbol / Arbusto";
  }

  let aptoDepartamento = true;
  let solRequerido: "BAJO" | "MEDIO" | "ALTO" = "MEDIO";
  let frecuenciaRiegoDias = 4;
  let luzDetalle = "Media sombra luminosa o sol suave de mañana (3–5 h)";
  let humedadDetalle = "Media; esperar a que se seque la capa superficial del sustrato";
  let temporadasSiembra = "PRIMAVERA,OTONO";

  switch (categoria) {
    case "Suculenta":
      aptoDepartamento = true;
      solRequerido = "ALTO";
      frecuenciaRiegoDias = 12;
      luzDetalle = "Sol directo o luz intensa junto a ventana luminosa";
      humedadDetalle = "Muy baja; sustrato drenante con perlita o arena gruesa";
      temporadasSiembra = "PRIMAVERA,VERANO";
      break;
    case "Interior":
    case "Helecho / Sombra":
      aptoDepartamento = true;
      solRequerido = "BAJO";
      frecuenciaRiegoDias = categoria === "Helecho / Sombra" ? 3 : 6;
      luzDetalle = "Luz indirecta media a baja, sin sol directo fuerte";
      humedadDetalle = categoria === "Helecho / Sombra" ? "Alta; mantener sustrato húmedo sin encharcar" : "Media; evitar encharcamientos";
      temporadasSiembra = "PRIMAVERA,VERANO,OTONO";
      break;
    case "Aromática":
    case "Huerta":
      aptoDepartamento = true;
      solRequerido = /tomate|romero|limon|naranj|mandarin|pimiento|morron/.test(lowerCommon) ? "ALTO" : "MEDIO";
      frecuenciaRiegoDias = 2;
      luzDetalle = solRequerido === "ALTO" ? "Sol directo mínimo 5–6 h diarias" : "4 h de sol suave o media sombra luminosa";
      humedadDetalle = "Media; riego regular en la base evitando mojar el follaje";
      temporadasSiembra = "PRIMAVERA,VERANO,OTONO";
      break;
    case "Trepadora":
      aptoDepartamento = /jazmín|potus|hiedra/.test(lowerCommon);
      solRequerido = "ALTO";
      frecuenciaRiegoDias = 4;
      luzDetalle = "Sol directo o media sombra con soporte o tutor";
      humedadDetalle = "Media; buen drenaje en la base";
      temporadasSiembra = "PRIMAVERA,VERANO";
      break;
    case "Árbol / Arbusto":
      aptoDepartamento = false;
      solRequerido = "ALTO";
      frecuenciaRiegoDias = 6;
      luzDetalle = "Pleno sol en suelo abierto o patio amplio";
      humedadDetalle = "Baja a media una vez establecida";
      temporadasSiembra = "OTONO,INVIERNO,PRIMAVERA";
      break;
    case "Acuática":
      aptoDepartamento = false;
      solRequerido = "MEDIO";
      frecuenciaRiegoDias = 1;
      luzDetalle = "Sol suave o media sombra luminosa";
      humedadDetalle = "Muy alta; zona húmeda, estanque o suelo anegado";
      temporadasSiembra = "PRIMAVERA,VERANO";
      break;
    default:
      aptoDepartamento = true;
      solRequerido = "MEDIO";
      frecuenciaRiegoDias = 4;
      break;
  }

  const uniqueRegions = regions.length > 0 ? regions : ["NOA", "CENTRO", "LITORAL"];
  const climaIdeal =
    uniqueRegions.includes("PATAGONIA") && !uniqueRegions.includes("NOA")
      ? "Templado frío a fresco"
      : uniqueRegions.includes("CUYO") && !uniqueRegions.includes("LITORAL")
        ? "Templado seco a semiárido"
        : uniqueRegions.includes("NOA") && uniqueRegions.includes("LITORAL")
          ? "Subtropical a templado cálido"
          : "Templado argentino";

  const origenTexto = isNative
    ? "Especie autóctona registrada en Argentina"
    : "Especie registrada y cultivada en Argentina";

  const aptitudTexto = aptoDepartamento
    ? "Apta para maceta en balcón/interior luminoso o patio."
    : "Recomendada para patio amplio, jardín o vereda en suelo directo.";

  const descripcion = `${origenTexto} (${scientific}). Categoría ${categoria.toLowerCase()}, adaptada a regiones ${uniqueRegions.join(", ")}. ${aptitudTexto}`;

  return {
    nombreComun: commonName,
    nombreCientifico: scientific,
    categoria,
    esAutoctona: isNative,
    regionesCompatibles: uniqueRegions.join(","),
    aptoDepartamento,
    aptoCasa: true,
    solRequerido,
    climaIdeal,
    temporadasSiembra,
    frecuenciaRiegoDias,
    luzDetalle,
    humedadDetalle,
    descripcion,
    imagenUrl: "/icon.svg",
  };
}

async function main() {
  console.log("1/4 Resolviendo place_ids regionales en iNaturalist...");
  const regionQueries: Array<{ region: string; query: string; fragment: string }> = [
    { region: "NOA", query: "Tucuman Argentina", fragment: "Tucumán" },
    { region: "NOA", query: "Salta Argentina", fragment: "Salta" },
    { region: "LITORAL", query: "Misiones Argentina", fragment: "Misiones" },
    { region: "LITORAL", query: "Corrientes Argentina", fragment: "Corrientes" },
    { region: "CENTRO", query: "Cordoba Argentina", fragment: "Córdoba" },
    { region: "CENTRO", query: "Buenos Aires Argentina", fragment: "Buenos Aires" },
    { region: "CUYO", query: "Mendoza Argentina", fragment: "Mendoza" },
    { region: "PATAGONIA", query: "Rio Negro Argentina", fragment: "Río Negro" },
    { region: "PATAGONIA", query: "Neuquen Argentina", fragment: "Neuquén" },
  ];

  const regionsByScientific = new Map<string, Set<string>>();

  for (const rq of regionQueries) {
    const placeId = await resolvePlaceId(rq.query, rq.fragment);
    await sleep(450);
    if (!placeId) continue;
    const url = `${INAT_BASE}/observations/species_counts?place_id=${placeId}&taxon_id=${PLANTAE_TAXON_ID}&hrank=species&lrank=species&per_page=500&page=1`;
    const data = await fetchJson<INatSpeciesCountsResponse>(url);
    console.log(`   - ${rq.region} (${rq.query}, id=${placeId}): ${data.results.length} taxones`);
    for (const row of data.results) {
      const sci = row.taxon?.name?.trim();
      if (!sci || !BINOMIAL_REGEX.test(sci)) continue;
      if (!regionsByScientific.has(sci)) {
        regionsByScientific.set(sci, new Set());
      }
      regionsByScientific.get(sci)!.add(rq.region);
    }
    await sleep(550);
  }

  console.log("2/4 Consultando listado de especies nativas en Argentina...");
  const nativeSet = new Set<string>();
  for (const page of [1, 2]) {
    const url = `${INAT_BASE}/observations/species_counts?place_id=${ARGENTINA_PLACE_ID}&taxon_id=${PLANTAE_TAXON_ID}&native=true&hrank=species&lrank=species&per_page=500&page=${page}`;
    const data = await fetchJson<INatSpeciesCountsResponse>(url);
    for (const row of data.results) {
      if (row.taxon?.name) nativeSet.add(row.taxon.name.trim());
    }
    await sleep(550);
  }
  console.log(`   - Nativas detectadas: ${nativeSet.size}`);

  console.log("3/4 Descargando catálogo general de plantas de Argentina (páginas 1..4)...");
  const byScientific = new Map<string, EspecieSeedItem>();

  for (const page of [1, 2, 3, 4]) {
    const url = `${INAT_BASE}/observations/species_counts?place_id=${ARGENTINA_PLACE_ID}&taxon_id=${PLANTAE_TAXON_ID}&locale=es&hrank=species&lrank=species&per_page=500&page=${page}`;
    const data = await fetchJson<INatSpeciesCountsResponse>(url);
    console.log(`   - Página ${page}: ${data.results.length} resultados`);
    for (const row of data.results) {
      const sci = row.taxon?.name?.trim();
      if (!sci || !BINOMIAL_REGEX.test(sci)) continue;
      if (byScientific.has(sci)) continue;

      const rawCommon = row.taxon.preferred_common_name?.trim() || "";
      const commonName = rawCommon ? capitalizeEs(rawCommon) : sci;
      const isNative = Boolean(row.taxon.native) || nativeSet.has(sci);
      const regions = Array.from(regionsByScientific.get(sci) ?? []);
      const item = classifyTaxon(sci, commonName, isNative, regions);
      const photoUrl = row.taxon.default_photo?.medium_url || row.taxon.default_photo?.square_url;
      if (photoUrl) {
        item.imagenUrl = photoUrl;
      }
      byScientific.set(sci, item);
    }
    await sleep(600);
  }

  console.log("4/4 Fusionando 16 especies curadas flagship...");
  for (const flagship of FLAGSHIP_SPECIES) {
    const existing = byScientific.get(flagship.nombreCientifico);
    // For Tomato cherry ("Solanum lycopersicum var. cerasiforme"), also peek "Solanum lycopersicum" photo if available
    const basePhoto =
      existing?.imagenUrl && existing.imagenUrl !== "/icon.svg"
        ? existing.imagenUrl
        : flagship.nombreCientifico.startsWith("Solanum lycopersicum")
          ? byScientific.get("Solanum lycopersicum")?.imagenUrl
          : undefined;

    byScientific.set(flagship.nombreCientifico, {
      ...flagship,
      imagenUrl: basePhoto && basePhoto !== "/icon.svg" ? basePhoto : flagship.imagenUrl,
    });
  }

  const finalCatalog = Array.from(byScientific.values()).sort((a, b) =>
    a.nombreComun.localeCompare(b.nombreComun, "es")
  );

  if (finalCatalog.length < 1000) {
    throw new Error(
      `Se esperaban >= 1000 especies, pero solo se recolectaron ${finalCatalog.length}.`
    );
  }

  const outDir = path.join(process.cwd(), "prisma", "data");
  mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, "especies-catalog.json");
  writeFileSync(outPath, JSON.stringify(finalCatalog, null, 2), "utf-8");

  const nativeCount = finalCatalog.filter((e) => e.esAutoctona).length;
  console.log(
    `Catálogo guardado en ${outPath}: ${finalCatalog.length} especies reales (${nativeCount} autóctonas).`
  );
}

main().catch((err) => {
  console.error("Error generando catálogo de especies:", err);
  process.exit(1);
});

import "dotenv/config";
import { readFileSync } from "node:fs";
import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/server/security/password";
import { FLAGSHIP_SPECIES, type EspecieSeedItem } from "./flagship-species";

const prisma = new PrismaClient();

const REGLAS_SEED = [
  {
    sintomaClave: "HOJAS_AMARILLAS",
    sustratoEstado: "HUMEDO",
    causaProbable: "Exceso de riego o drenaje deficiente en la maceta.",
    accionInmediata:
      "Suspendé el riego hasta que los primeros 3–4 cm de tierra estén secos y verificá que los orificios de drenaje no estén tapados.",
    prevencion:
      "Tocá el sustrato con el dedo antes de regar y vaciá el plato inferior luego de 15 minutos.",
  },
  {
    sintomaClave: "HOJAS_AMARILLAS",
    sustratoEstado: "SECO",
    causaProbable: "Falta de agua o carencia leve de nitrógeno.",
    accionInmediata:
      "Realizá un riego profundo lento hasta humedecer todo el cepellón y retiralo de corrientes de aire caliente.",
    prevencion:
      "Respetá la frecuencia sugerida de la especie y agregá compost maduro al inicio de primavera.",
  },
  {
    sintomaClave: "PUNTAS_MARRONES",
    sustratoEstado: "SECO",
    causaProbable: "Ambiente muy seco, viento cálido o golpe de sol directo.",
    accionInmediata:
      "Recortá solo la punta seca con tijera limpia y reubicá la maceta en media sombra o lejos de calefacción/aire.",
    prevencion:
      "Evitá riegos al mediodía y protegé hojas tiernas del sol fuerte de la tarde.",
  },
  {
    sintomaClave: "HOJAS_CAIDAS",
    sustratoEstado: "SECO",
    causaProbable: "Estrés hídrico agudo por falta de riego o ola de calor.",
    accionInmediata:
      "Regá por inmersión o de a poco en la base al atardecer y llevá la planta a un lugar fresco temporalmente.",
    prevencion:
      "Revisá la Agenda Hoy en días superiores a 32 °C para adelantar el riego si la tierra se seca rápido.",
  },
  {
    sintomaClave: "MANCHAS_BLANCAS",
    sustratoEstado: "HUMEDO",
    causaProbable: "Posible oídio (hongo superficial) por humedad ambiental alta y poca ventilación.",
    accionInmediata:
      "Retirá las hojas más afectadas, mejorá la ventilación y aplicá solución suave de jabón potásico o bicarbonato diluido.",
    prevencion:
      "Regá siempre directo a la tierra sin mojar el follaje, especialmente al caer la tarde.",
  },
  {
    sintomaClave: "INSECTOS_VISIBLES",
    sustratoEstado: "CUALQUIERA",
    causaProbable: "Presencia probable de pulgón, cochinilla o mosca blanca en brotes tiernos.",
    accionInmediata:
      "Aislá la planta de otras cercanas, limpiá hojas y tallos con agua y jabón potásico cada 4 días.",
    prevencion:
      "Fomentá ventilación adecuada y evitá exceso de fertilizante nitrogenado.",
  },
  {
    sintomaClave: "PUNTAS_MARRONES",
    sustratoEstado: "HUMEDO",
    causaProbable: "Acumulación de sales minerales o pudrición inicial de puntas radiculares por humedad constante.",
    accionInmediata:
      "Espaciá los riegos hasta secar los primeros 3 cm de sustrato y revisá el drenaje de la maceta.",
    prevencion:
      "Usá agua reposada y evitá fertilizar en exceso durante meses fríos o con sustrato saturado.",
  },
  {
    sintomaClave: "HOJAS_CAIDAS",
    sustratoEstado: "HUMEDO",
    causaProbable: "Asfixia radicular por exceso de agua o encharcamiento prolongado.",
    accionInmediata:
      "Suspendé el riego de inmediato, retirala del plato con agua y aireá suavemente la tierra o cambiá el sustrato si huele a humedad ácida.",
    prevencion:
      "Mezclá perlita o arena gruesa en el sustrato y verificá que todos los agujeros de drenaje estén despejados.",
  },
  {
    sintomaClave: "MANCHAS_NEGRAS",
    sustratoEstado: "HUMEDO",
    causaProbable: "Hongo foliar (mancha negra o alternaria) favorecido por follaje mojado y poca ventilación.",
    accionInmediata:
      "Podá y descartá las hojas manchadas sin compostarlas y desinfectá la tijera con alcohol al 70%.",
    prevencion:
      "Regá siempre directo a la tierra evitando salpicar las hojas y separá macetas demasiado juntas.",
  },
  {
    sintomaClave: "HOJAS_QUEMADAS",
    sustratoEstado: "CUALQUIERA",
    causaProbable: "Golpe de sol directo repentino (especialmente por la tarde) o exceso de fertilizante concentrado.",
    accionInmediata:
      "Mové la planta a media sombra filtrada o sol suave de mañana y lavá el sustrato si fertilizaste recientemente.",
    prevencion:
      "Aclimatá gradualmente las especies antes de exponerlas a pleno sol en verano.",
  },
  {
    sintomaClave: "CRECIMIENTO_LENTO",
    sustratoEstado: "SECO",
    causaProbable: "Maceta pequeña con raíces comprimidas, sustrato agotado o falta de luz adecuada.",
    accionInmediata:
      "Revisá si salen raíces por el drenaje para evaluar trasplante y renová la capa superior con compost maduro.",
    prevencion:
      "Respetá los requerimientos de luz de la especie y renová parte del sustrato al inicio de primavera.",
  },
  {
    sintomaClave: "INSECTOS_VISIBLES",
    sustratoEstado: "SECO",
    causaProbable: "Posible arañuela roja o trips favorecidos por aire seco y calor intenso.",
    accionInmediata:
      "Limpiá el envés de las hojas con un paño húmedo y aplicá jabón potásico o aceite de neem al atardecer.",
    prevencion:
      "Mantené buena ventilación y evitá ubicar la maceta pegada a radiadores o aire acondicionado caliente.",
  },
];

function loadCatalogFromJson(): EspecieSeedItem[] {
  const catalogPath = path.join(process.cwd(), "prisma", "data", "especies-catalog.json");
  const raw = readFileSync(catalogPath, "utf-8");
  return JSON.parse(raw) as EspecieSeedItem[];
}

async function main() {
  console.log("Iniciando seed regional de Smart-Leaf 2.0 (+1.000 especies)...");

  const catalog = loadCatalogFromJson();
  const catalogBySci = new Map(catalog.map((c) => [c.nombreCientifico, c]));

  const existingRecords = await prisma.especie.findMany({
    select: { nombreCientifico: true },
  });
  const existingSet = new Set(existingRecords.map((r) => r.nombreCientifico));

  const toInsert = catalog.filter((sp) => !existingSet.has(sp.nombreCientifico));
  const CHUNK_SIZE = 200;
  for (let i = 0; i < toInsert.length; i += CHUNK_SIZE) {
    const chunk = toInsert.slice(i, i + CHUNK_SIZE);
    await prisma.especie.createMany({ data: chunk });
  }

  // Garantizar fichas curadas flagship con la mejor imagen disponible del catálogo
  const speciesByScientific = new Map<string, string>();
  for (const sp of FLAGSHIP_SPECIES) {
    const fromCatalog = catalogBySci.get(sp.nombreCientifico);
    const merged: EspecieSeedItem = {
      ...sp,
      imagenUrl:
        fromCatalog?.imagenUrl && fromCatalog.imagenUrl !== "/icon.svg"
          ? fromCatalog.imagenUrl
          : sp.imagenUrl,
    };
    const saved = await prisma.especie.upsert({
      where: { nombreCientifico: merged.nombreCientifico },
      update: merged,
      create: merged,
    });
    speciesByScientific.set(merged.nombreCientifico, saved.id);
  }

  const totalSpecies = await prisma.especie.count();

  const existingRules = await prisma.reglaDiagnostico.findMany({
    select: { sintomaClave: true, sustratoEstado: true },
  });
  const existingRuleKeys = new Set(
    existingRules.map((r) => `${r.sintomaClave}::${r.sustratoEstado}`)
  );
  const rulesToInsert = REGLAS_SEED.filter(
    (r) => !existingRuleKeys.has(`${r.sintomaClave}::${r.sustratoEstado}`)
  );
  if (rulesToInsert.length > 0) {
    await prisma.reglaDiagnostico.createMany({ data: rulesToInsert });
  }
  const totalRules = await prisma.reglaDiagnostico.count();

  const demoPasswordHash = hashPassword("SmartLeaf123!");

  const julian = await prisma.usuario.upsert({
    where: { email: "demo@smartleaf.app" },
    update: {},
    create: {
      email: "demo@smartleaf.app",
      username: "julian_tuc",
      passwordHash: demoPasswordHash,
      nombre: "Julián Ruiz",
      regionClimatica: "NOA",
      ciudad: "San Miguel de Tucumán",
      tipoVivienda: "DEPARTAMENTO_BALCON",
      nivelSol: "MEDIO",
      priorizarAutoctonas: true,
      huertaVisibleAmigos: true,
    },
  });

  const sofia = await prisma.usuario.upsert({
    where: { email: "sofia@smartleaf.app" },
    update: {},
    create: {
      email: "sofia@smartleaf.app",
      username: "sofia_patio",
      passwordHash: demoPasswordHash,
      nombre: "Sofía Méndez",
      regionClimatica: "NOA",
      ciudad: "Yerba Buena",
      tipoVivienda: "CASA_PATIO",
      nivelSol: "ALTO",
      priorizarAutoctonas: true,
      huertaVisibleAmigos: true,
    },
  });

  const mateo = await prisma.usuario.upsert({
    where: { email: "mateo@smartleaf.app" },
    update: {},
    create: {
      email: "mateo@smartleaf.app",
      username: "mateo_balcon",
      passwordHash: demoPasswordHash,
      nombre: "Mateo Sosa",
      regionClimatica: "CUYO",
      ciudad: "Mendoza",
      tipoVivienda: "DEPARTAMENTO_INTERIOR",
      nivelSol: "BAJO",
      priorizarAutoctonas: true,
      huertaVisibleAmigos: true,
    },
  });

  const now = new Date();
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000);
  const daysAhead = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000);

  const julianPlantsCount = await prisma.plantaUsuario.count({
    where: { usuarioId: julian.id },
  });

  if (julianPlantsCount === 0) {
    await prisma.plantaUsuario.createMany({
      data: [
        {
          usuarioId: julian.id,
          especieId: speciesByScientific.get("Aloysia polystachya"),
          apodo: "Burrito del mate",
          ubicacion: "Balcón",
          fechaPlantacion: daysAgo(45),
          frecuenciaRiegoDias: 3,
          ultimoRiego: daysAgo(3),
          proximoRiego: now,
          estadoSalud: "SALUDABLE",
        },
        {
          usuarioId: julian.id,
          especieId: speciesByScientific.get("Ocimum basilicum"),
          apodo: "Albahaca cocina",
          ubicacion: "Balcón",
          fechaPlantacion: daysAgo(20),
          frecuenciaRiegoDias: 2,
          ultimoRiego: daysAgo(3),
          proximoRiego: daysAgo(1),
          estadoSalud: "ATENCION",
        },
        {
          usuarioId: julian.id,
          especieId: speciesByScientific.get("Epipremnum aureum"),
          apodo: "Potus del living",
          ubicacion: "Interior",
          fechaPlantacion: daysAgo(90),
          frecuenciaRiegoDias: 7,
          ultimoRiego: daysAgo(2),
          proximoRiego: daysAhead(5),
          estadoSalud: "SALUDABLE",
        },
      ],
    });
  }

  // Asegurar evento inicial en plantas de Julián
  const julianPlants = await prisma.plantaUsuario.findMany({
    where: { usuarioId: julian.id },
    select: { id: true, fechaPlantacion: true },
  });
  const julianEventsCount = await prisma.eventoCuidado.count({
    where: { plantaUsuarioId: { in: julianPlants.map((p) => p.id) } },
  });
  if (julianEventsCount === 0 && julianPlants.length > 0) {
    await prisma.eventoCuidado.createMany({
      data: julianPlants.map((p) => ({
        plantaUsuarioId: p.id,
        tipo: "OBSERVACION",
        fecha: p.fechaPlantacion,
        notas: "Registro inicial en Smart-Leaf",
      })),
    });
  }

  const sofiaPlantsCount = await prisma.plantaUsuario.count({
    where: { usuarioId: sofia.id },
  });

  if (sofiaPlantsCount === 0) {
    await prisma.plantaUsuario.createMany({
      data: [
        {
          usuarioId: sofia.id,
          especieId: speciesByScientific.get("Salvia guaranitica"),
          apodo: "Salvia de los colibríes",
          ubicacion: "Patio",
          fechaPlantacion: daysAgo(60),
          frecuenciaRiegoDias: 2,
          ultimoRiego: daysAgo(1),
          proximoRiego: daysAhead(1),
          estadoSalud: "SALUDABLE",
        },
        {
          usuarioId: sofia.id,
          especieId: speciesByScientific.get("Passiflora caerulea"),
          apodo: "Mburucuyá pérgola",
          ubicacion: "Patio",
          fechaPlantacion: daysAgo(120),
          frecuenciaRiegoDias: 3,
          ultimoRiego: daysAgo(2),
          proximoRiego: daysAhead(1),
          estadoSalud: "SALUDABLE",
        },
        {
          usuarioId: sofia.id,
          especieId: speciesByScientific.get("Solanum lycopersicum var. cerasiforme"),
          apodo: "Cherrys del cerco",
          ubicacion: "Patio",
          fechaPlantacion: daysAgo(35),
          frecuenciaRiegoDias: 2,
          ultimoRiego: daysAgo(2),
          proximoRiego: now,
          estadoSalud: "SALUDABLE",
        },
      ],
    });
  }

  const mateoPlantsCount = await prisma.plantaUsuario.count({
    where: { usuarioId: mateo.id },
  });

  if (mateoPlantsCount === 0) {
    await prisma.plantaUsuario.createMany({
      data: [
        {
          usuarioId: mateo.id,
          especieId: speciesByScientific.get("Epipremnum aureum"),
          apodo: "Potus escritorio",
          ubicacion: "Interior",
          fechaPlantacion: daysAgo(50),
          frecuenciaRiegoDias: 7,
          ultimoRiego: daysAgo(4),
          proximoRiego: daysAhead(3),
          estadoSalud: "SALUDABLE",
        },
        {
          usuarioId: mateo.id,
          especieId: speciesByScientific.get("Dracaena trifasciata"),
          apodo: "Lengua de suegra",
          ubicacion: "Dormitorio",
          fechaPlantacion: daysAgo(100),
          frecuenciaRiegoDias: 12,
          ultimoRiego: daysAgo(5),
          proximoRiego: daysAhead(7),
          estadoSalud: "SALUDABLE",
        },
      ],
    });
  }

  await prisma.amistad.upsert({
    where: {
      solicitanteId_destinatarioId: {
        solicitanteId: julian.id,
        destinatarioId: sofia.id,
      },
    },
    update: { estado: "ACEPTADA" },
    create: {
      solicitanteId: julian.id,
      destinatarioId: sofia.id,
      estado: "ACEPTADA",
    },
  });

  // Solicitud pendiente de Mateo -> Julián (solo si aún no existe ninguna relación entre ambos)
  const existingMateoJulian = await prisma.amistad.findFirst({
    where: {
      OR: [
        { solicitanteId: mateo.id, destinatarioId: julian.id },
        { solicitanteId: julian.id, destinatarioId: mateo.id },
      ],
    },
  });
  if (!existingMateoJulian) {
    await prisma.amistad.create({
      data: {
        solicitanteId: mateo.id,
        destinatarioId: julian.id,
        estado: "PENDIENTE",
      },
    });
  }

  console.log(
    `Seed completado: ${totalSpecies} especies en SQLite (${toInsert.length} nuevas insertadas), ${totalRules} reglas (${rulesToInsert.length} nuevas), 3 usuarios demo (@julian_tuc, @sofia_patio, @mateo_balcon).`
  );
}

main()
  .catch((err) => {
    console.error("Error ejecutando seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

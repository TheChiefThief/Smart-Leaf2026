import Link from "next/link";
import { redirect } from "next/navigation";
import { CalendarCheck, CloudRain, Droplets, ThermometerSun } from "lucide-react";
import { TodayChecklist, type TodayTaskPlant } from "@/components/TodayChecklist";
import { prisma } from "@/lib/db";
import { getSessionUser } from "@/server/security/session";
import { GardenService } from "@/server/services/GardenService";
import { getRegionalWeather } from "@/server/services/WeatherService";
import { REGION_LABELS, type RegionClimatica } from "@/server/domain/envTypes";

const gardenService = new GardenService();

export default async function HoyPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const [user, plantas] = await Promise.all([
    prisma.usuario.findUnique({
      where: { id: session.userId },
      select: {
        regionClimatica: true,
        ciudad: true,
      },
    }),
    gardenService.listUserPlants(session.userId),
  ]);

  if (!user) redirect("/login");

  const weather = await getRegionalWeather(user.regionClimatica);

  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);

  const paraHoy: TodayTaskPlant[] = plantas
    .filter((p) => p.proximoRiego <= endOfToday)
    .map((p) => ({
      id: p.id,
      apodo: p.apodo,
      ubicacion: p.ubicacion,
      frecuenciaRiegoDias: p.frecuenciaRiegoDias,
      proximoRiego: p.proximoRiego.toISOString(),
      nombreComun: p.especie?.nombreComun ?? null,
    }));

  const proximas = plantas.filter((p) => p.proximoRiego > endOfToday);
  const regionShort =
    REGION_LABELS[user.regionClimatica as RegionClimatica]?.split(" ")[0] ??
    user.regionClimatica;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Agenda de Hoy</h1>
        <p className="text-sm text-gray-600">
          Riegos pendientes y clima actual en {user.ciudad} ({regionShort}).
        </p>
      </div>

      {weather ? (
        <section className="rounded-2xl border border-sky-100 bg-gradient-to-br from-white to-sky-50/70 p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-100 text-sky-700">
                <ThermometerSun className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-sky-800">
                  Clima regional (Open-Meteo)
                </p>
                <p className="text-base font-bold text-gray-900">
                  {weather.temperatureC} °C · {weather.humidityPct}% humedad
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-sky-800 shadow-xs">
              <CloudRain className="h-3.5 w-3.5" />
              Lluvia hoy: {weather.precipitationProbPct}% ({weather.rainMmToday} mm)
            </div>
          </div>

          <p className="mt-2.5 text-xs leading-relaxed text-gray-700">
            {weather.tip}
          </p>
        </section>
      ) : (
        <section className="rounded-2xl border border-gray-200 bg-white p-3.5 text-xs text-gray-600">
          Pronóstico regional no disponible sin conexión; tu agenda local sigue operativa.
        </section>
      )}

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-bold uppercase tracking-wide text-[#1B5E20]">
            <CalendarCheck className="h-4 w-4" />
            Para regar hoy ({paraHoy.length})
          </h2>
          <Link
            href="/huerta"
            className="text-xs font-semibold text-[#2E7D32] hover:underline"
          >
            Ver toda Mi Huerta
          </Link>
        </div>

        <TodayChecklist initialTasks={paraHoy} />
      </section>

      {proximas.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="flex items-center gap-1.5 text-sm font-bold uppercase tracking-wide text-gray-500">
            <Droplets className="h-4 w-4 text-sky-600" />
            Próximos riegos ({proximas.length})
          </h2>
          {proximas.map((p) => (
            <Link
              key={p.id}
              href={`/huerta/${p.id}`}
              className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm hover:border-green-200"
            >
              <div>
                <span className="font-medium text-gray-800">{p.apodo}</span>
                <span className="ml-2 text-xs text-gray-500">· {p.ubicacion}</span>
              </div>
              <span className="text-xs font-medium text-gray-500">
                {p.proximoRiego.toLocaleDateString("es-AR")}
              </span>
            </Link>
          ))}
        </section>
      ) : null}
    </div>
  );
}

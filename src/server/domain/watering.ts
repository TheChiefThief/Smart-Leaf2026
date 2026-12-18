export const MS_PER_DAY = 24 * 60 * 60 * 1000;

export function calculateNextWateringDate(
  fromDate: Date,
  frecuenciaRiegoDias: number
): Date {
  return new Date(fromDate.getTime() + frecuenciaRiegoDias * MS_PER_DAY);
}

export type WateringStatusKind = "ATRASADA" | "HOY" | "MANANA" | "FUTURO";

export interface WateringStatus {
  status: WateringStatusKind;
  diffDays: number;
  label: string;
}

export function getWateringStatus(
  proximoRiego: Date,
  now: Date = new Date()
): WateringStatus {
  const diffDays = Math.ceil((proximoRiego.getTime() - now.getTime()) / MS_PER_DAY);

  if (diffDays < 0) {
    const overdueDays = Math.abs(diffDays);
    return {
      status: "ATRASADA",
      diffDays,
      label: `Atrasada (${overdueDays} d)`,
    };
  }
  if (diffDays === 0) {
    return {
      status: "HOY",
      diffDays: 0,
      label: "Regar hoy",
    };
  }
  if (diffDays === 1) {
    return {
      status: "MANANA",
      diffDays: 1,
      label: "Riego mañana",
    };
  }
  return {
    status: "FUTURO",
    diffDays,
    label: `En ${diffDays} días`,
  };
}

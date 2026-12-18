import { describe, expect, it } from "vitest";
import {
  MS_PER_DAY,
  calculateNextWateringDate,
  getWateringStatus,
} from "@/server/domain/watering";

describe("Dominio — Cálculo y estado de riego", () => {
  it("calculateNextWateringDate suma N días exactos sin mutar la fecha base", () => {
    const base = new Date("2026-12-10T12:00:00.000Z");
    const next = calculateNextWateringDate(base, 4);

    expect(base.toISOString()).toBe("2026-12-10T12:00:00.000Z");
    expect(next.getTime() - base.getTime()).toBe(4 * MS_PER_DAY);
  });

  it("getWateringStatus clasifica ATRASADA, HOY, MANANA y FUTURO en español", () => {
    const now = new Date("2026-12-10T12:00:00.000Z");

    const overdue = getWateringStatus(
      new Date(now.getTime() - 2 * MS_PER_DAY),
      now
    );
    expect(overdue).toEqual({
      status: "ATRASADA",
      diffDays: -2,
      label: "Atrasada (2 d)",
    });

    const today = getWateringStatus(new Date(now.getTime()), now);
    expect(today).toEqual({
      status: "HOY",
      diffDays: 0,
      label: "Regar hoy",
    });

    const tomorrow = getWateringStatus(
      new Date(now.getTime() + 1 * MS_PER_DAY),
      now
    );
    expect(tomorrow).toEqual({
      status: "MANANA",
      diffDays: 1,
      label: "Riego mañana",
    });

    const future = getWateringStatus(
      new Date(now.getTime() + 5 * MS_PER_DAY),
      now
    );
    expect(future).toEqual({
      status: "FUTURO",
      diffDays: 5,
      label: "En 5 días",
    });
  });
});

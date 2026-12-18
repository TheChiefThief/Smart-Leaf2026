"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  Clock,
  Search,
  Sprout,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import type {
  PublicFriendUser,
  UserSearchRelation,
} from "@/server/services/FriendsService";
import { VIVIENDA_LABELS, type TipoVivienda } from "@/server/domain/envTypes";

export interface FriendOverviewDto {
  friends: Array<{
    friendshipId: string;
    createdAt: string;
    friend: PublicFriendUser;
  }>;
  pendingReceived: Array<{
    friendshipId: string;
    createdAt: string;
    from: PublicFriendUser;
  }>;
  pendingSent: Array<{
    friendshipId: string;
    createdAt: string;
    to: PublicFriendUser;
  }>;
}

interface SearchUserResult extends PublicFriendUser {
  relationStatus: UserSearchRelation;
  friendshipId: string | null;
}

interface FriendsManagerProps {
  initialOverview: FriendOverviewDto;
}

export function FriendsManager({ initialOverview }: FriendsManagerProps) {
  const router = useRouter();
  const [overview, setOverview] = useState<FriendOverviewDto>(initialOverview);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchUserResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    setOverview(initialOverview);
  }, [initialOverview]);

  useEffect(() => {
    const clean = searchQuery.trim().replace(/^@/, "");
    if (clean.length < 2) {
      setSearchResults([]);
      return;
    }
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/friends?q=${encodeURIComponent(clean)}`);
        if (!res.ok) return;
        const json = (await res.json()) as { users?: SearchUserResult[] };
        if (!cancelled) {
          setSearchResults(json.users ?? []);
        }
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  async function refreshOverview() {
    const res = await fetch("/api/friends");
    if (res.ok) {
      const json = (await res.json()) as FriendOverviewDto;
      setOverview(json);
    }
    router.refresh();
  }

  async function handleSendRequest(username: string) {
    setBusyId(username);
    setMessage(null);
    try {
      const res = await fetch("/api/friends/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const json = (await res.json()) as { message?: string };
      if (!res.ok) {
        setMessage(json.message ?? "No se pudo enviar la solicitud.");
        return;
      }
      setMessage(`Solicitud enviada a @${username}.`);
      setSearchResults((prev) =>
        prev.map((u) =>
          u.username === username ? { ...u, relationStatus: "PENDIENTE_ENVIADA" } : u
        )
      );
      await refreshOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRespond(
    friendshipId: string,
    action: "ACEPTAR" | "RECHAZAR"
  ) {
    setBusyId(friendshipId);
    setMessage(null);
    try {
      const res = await fetch(`/api/friends/${friendshipId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      if (!res.ok) return;
      setMessage(
        action === "ACEPTAR"
          ? "¡Solicitud aceptada! Ya podés visitar su huerta."
          : "Solicitud rechazada."
      );
      await refreshOverview();
    } finally {
      setBusyId(null);
    }
  }

  async function handleRemove(friendshipId: string) {
    setBusyId(friendshipId);
    setMessage(null);
    try {
      const res = await fetch(`/api/friends/${friendshipId}`, {
        method: "DELETE",
      });
      if (!res.ok) return;
      await refreshOverview();
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Amigos y Huertas</h1>
        <p className="text-sm text-gray-600">
          Buscá jardineros por @usuario o ciudad y visitá sus huertas en modo lectura.
        </p>
      </div>

      <section className="rounded-2xl border border-green-100 bg-white p-3.5 shadow-sm">
        <label className="block text-xs font-semibold text-gray-700">
          Buscar otros usuarios (ej. sofia, mateo, Tucumán)
        </label>
        <div className="relative mt-1.5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Escribí al menos 2 letras para buscar..."
            className="w-full rounded-xl border border-gray-200 bg-[#F7FAF7] py-2 pl-9 pr-3 text-sm focus:border-[#2E7D32] focus:bg-white focus:outline-none"
          />
        </div>

        {searching ? (
          <p className="mt-2 text-xs text-gray-500">Buscando usuarios...</p>
        ) : null}

        {searchResults.length > 0 ? (
          <ul className="mt-3 divide-y divide-gray-100 rounded-xl border border-gray-100">
            {searchResults.map((u) => (
              <li
                key={u.id}
                className="flex items-center justify-between gap-2 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {u.nombre}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    @{u.username} · {u.ciudad}
                  </p>
                </div>

                {u.relationStatus === "NONE" ? (
                  <button
                    type="button"
                    disabled={busyId === u.username}
                    onClick={() => handleSendRequest(u.username)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#2E7D32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E20] disabled:opacity-60"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Agregar
                  </button>
                ) : u.relationStatus === "ACEPTADA" ? (
                  <Link
                    href={`/amigos/${u.username}`}
                    className="shrink-0 rounded-xl bg-[#E8F5E9] px-3 py-1.5 text-xs font-semibold text-[#1B5E20]"
                  >
                    Ver huerta
                  </Link>
                ) : (
                  <span className="shrink-0 rounded-xl bg-gray-100 px-2.5 py-1 text-[11px] font-medium text-gray-600">
                    Pendiente
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      {message ? (
        <div className="rounded-xl border border-green-200 bg-[#E8F5E9] px-3.5 py-2 text-xs font-medium text-[#1B5E20]">
          {message}
        </div>
      ) : null}

      {overview.pendingReceived.length > 0 ? (
        <section className="space-y-2.5">
          <h2 className="text-xs font-bold uppercase tracking-wide text-[#1B5E20]">
            Solicitudes recibidas ({overview.pendingReceived.length})
          </h2>
          {overview.pendingReceived.map((req) => (
            <div
              key={req.friendshipId}
              className="flex items-center justify-between gap-3 rounded-2xl border border-green-200 bg-white p-3.5 shadow-sm"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-gray-900">
                  {req.from.nombre}
                </p>
                <p className="truncate text-xs text-gray-500">
                  @{req.from.username} · {req.from.ciudad}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={busyId === req.friendshipId}
                  onClick={() => handleRespond(req.friendshipId, "ACEPTAR")}
                  className="inline-flex items-center gap-1 rounded-xl bg-[#2E7D32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#1B5E20]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Aceptar
                </button>
                <button
                  type="button"
                  disabled={busyId === req.friendshipId}
                  onClick={() => handleRespond(req.friendshipId, "RECHAZAR")}
                  aria-label={`Rechazar solicitud de ${req.from.username}`}
                  className="inline-flex items-center rounded-xl border border-gray-200 px-2.5 py-1.5 text-xs text-gray-600 hover:bg-gray-50"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </section>
      ) : null}

      {overview.pendingSent.length > 0 ? (
        <section className="space-y-2">
          <h2 className="text-xs font-bold uppercase tracking-wide text-gray-500">
            Solicitudes enviadas ({overview.pendingSent.length})
          </h2>
          {overview.pendingSent.map((req) => (
            <div
              key={req.friendshipId}
              className="flex items-center justify-between gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3"
            >
              <div className="flex items-center gap-2 text-xs text-gray-700">
                <Clock className="h-3.5 w-3.5 text-amber-500" />
                <span>
                  Esperando respuesta de <strong>@{req.to.username}</strong>
                </span>
              </div>
              <button
                type="button"
                disabled={busyId === req.friendshipId}
                onClick={() => handleRemove(req.friendshipId)}
                className="text-xs font-semibold text-gray-500 hover:text-red-600"
              >
                Cancelar
              </button>
            </div>
          ))}
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wide text-gray-600">
          Mis amigos ({overview.friends.length})
        </h2>

        {overview.friends.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-green-300 bg-white p-8 text-center">
            <Users className="mx-auto h-10 w-10 text-[#2E7D32]" />
            <h3 className="mt-3 text-base font-semibold text-gray-900">
              Aún no tenés amigos aceptados
            </h3>
            <p className="mt-1 text-sm text-gray-600">
              Usá el buscador de arriba para conectar con otros usuarios y visitar sus huertas.
            </p>
          </div>
        ) : (
          <div className="grid gap-3">
            {overview.friends.map(({ friendshipId, friend }) => (
              <article
                key={friendshipId}
                className="flex items-center justify-between gap-3 rounded-2xl border border-green-100 bg-white p-4 shadow-sm"
              >
                <div className="min-w-0">
                  <h3 className="truncate text-base font-bold text-gray-900">
                    {friend.nombre}
                  </h3>
                  <p className="truncate text-xs text-gray-500">
                    @{friend.username} · {friend.ciudad} ·{" "}
                    {VIVIENDA_LABELS[friend.tipoVivienda as TipoVivienda] ??
                      friend.tipoVivienda}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/amigos/${friend.username}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#2E7D32] px-3 py-2 text-xs font-semibold text-white hover:bg-[#1B5E20]"
                  >
                    <Sprout className="h-3.5 w-3.5" />
                    Visitar huerta
                  </Link>
                  <button
                    type="button"
                    disabled={busyId === friendshipId}
                    onClick={() => handleRemove(friendshipId)}
                    title="Eliminar amistad"
                    aria-label={`Eliminar amistad con ${friend.username}`}
                    className="rounded-xl border border-gray-200 p-2 text-gray-500 hover:border-red-200 hover:text-red-600"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

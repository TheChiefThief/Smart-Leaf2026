import { z } from "zod";

export const friendRequestSchema = z.object({
  username: z
    .string()
    .trim()
    .transform((v) => v.replace(/^@/, "").toLowerCase())
    .pipe(
      z
        .string()
        .min(3, "El usuario debe tener al menos 3 caracteres.")
        .max(30, "El usuario no puede superar los 30 caracteres.")
    ),
});

export const respondFriendSchema = z.object({
  action: z.enum(["ACEPTAR", "RECHAZAR"]),
});

export type FriendRequestInput = z.infer<typeof friendRequestSchema>;
export type RespondFriendInput = z.infer<typeof respondFriendSchema>;

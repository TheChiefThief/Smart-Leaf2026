import { redirect } from "next/navigation";
import { getSessionUser } from "@/server/security/session";
import { ProfileService } from "@/server/services/ProfileService";
import { ProfileForm } from "@/components/ProfileForm";

const profileService = new ProfileService();

export default async function PerfilPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const profile = await profileService.getProfile(session.userId);
  if (!profile) redirect("/login");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Mi Perfil</h1>
        <p className="text-sm text-gray-600">
          Ajustá tu zona climática y tipo de vivienda para personalizar tus recomendaciones.
        </p>
      </div>

      <ProfileForm initialProfile={profile} />
    </div>
  );
}

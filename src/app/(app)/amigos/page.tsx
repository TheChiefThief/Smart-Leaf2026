import { redirect } from "next/navigation";
import { FriendsManager, type FriendOverviewDto } from "@/components/FriendsManager";
import { getSessionUser } from "@/server/security/session";
import { FriendsService } from "@/server/services/FriendsService";

const friendsService = new FriendsService();

export default async function AmigosPage() {
  const session = await getSessionUser();
  if (!session) redirect("/login");

  const overview = await friendsService.getSocialOverview(session.userId);

  const serialized: FriendOverviewDto = {
    friends: overview.friends.map((f) => ({
      friendshipId: f.friendshipId,
      createdAt: f.createdAt.toISOString(),
      friend: f.friend,
    })),
    pendingReceived: overview.pendingReceived.map((r) => ({
      friendshipId: r.friendshipId,
      createdAt: r.createdAt.toISOString(),
      from: r.from,
    })),
    pendingSent: overview.pendingSent.map((s) => ({
      friendshipId: s.friendshipId,
      createdAt: s.createdAt.toISOString(),
      to: s.to,
    })),
  };

  return <FriendsManager initialOverview={serialized} />;
}

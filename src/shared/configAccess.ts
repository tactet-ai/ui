import { useSession } from "@/shared/useSession";
import { canSeeLeadActions } from "@/shared/railGroups";

export function useCanChangeConfig(): boolean {
    const { user } = useSession();
    return canSeeLeadActions(user?.role);
}

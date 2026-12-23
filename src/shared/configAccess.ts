import { useSession } from "@/shared/useSession";
import { canSeeDevActions, canSeeLeadActions } from "@/shared/railGroups";

export function useCanChangeConfig(): boolean {
    const { user } = useSession();
    return canSeeLeadActions(user?.role);
}

export function useCanChangeProfiles(): boolean {
    const { user } = useSession();
    return canSeeDevActions(user?.role);
}

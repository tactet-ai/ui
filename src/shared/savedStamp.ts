import { useCallback } from "react";
import { useSession } from "@/shared/useSession";
import type { VersionLike } from "@/shared/UpdatedBy";

type Editor = { userName?: string | null; email?: string | null } | null | undefined;

export function stampSaved<T extends VersionLike>(
    obj: T,
    editor: Editor,
    configVersion: number,
): T {
    return {
        ...obj,
        lastUpdatedByName: editor?.userName || "",
        lastUpdatedByEmail: editor?.email ?? "",
        configVersion,
    };
}

export function useStampSaved() {
    const { user } = useSession();
    return useCallback(
        <T extends VersionLike>(obj: T, configVersion: number): T =>
            stampSaved(obj, user, configVersion),
        [user],
    );
}

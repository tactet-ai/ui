import * as API from "@/orval/tactet";
import { SysVariables } from "@/orval/tactet.schemas";
import { uiText } from "@/shared/uiText";
import { onUserChange } from "@/shared/userState";

export const OPTIONAL_SYS_VARIABLES: SysVariables[] = Object.values(SysVariables);

const ALWAYS_AVAILABLE = ["inputs", "request", "secret", "exists"];

export function alwaysAvailableSysVariables(
    optional: readonly string[] = OPTIONAL_SYS_VARIABLES,
): string[] {
    return ALWAYS_AVAILABLE.filter((name) => !optional.includes(name));
}

export function sysVariableHelp(name: string): string {
    return (
        {
            userEmail: uiText("sysVariables.userEmail"),
            userSession: uiText("sysVariables.userSession"),
            serverIp: uiText("sysVariables.serverIp"),
            cookies: uiText("sysVariables.cookies"),
            inputs: uiText("sysVariables.inputs"),
            request: uiText("sysVariables.request"),
            secret: uiText("sysVariables.secret"),
            exists: uiText("sysVariables.exists"),
        }[name] ?? ""
    );
}

let enabledSysVariables: string[] | null = null;
let loadingSysVariables: Promise<void> | null = null;

let sysVariablesGeneration = 0;

export function loadEnabledSysVariables(): Promise<void> {
    if (enabledSysVariables !== null) return Promise.resolve();
    if (loadingSysVariables) return loadingSysVariables;
    const generation = sysVariablesGeneration;
    loadingSysVariables = (async () => {
        try {
            const resp = await API.getSystemConfigPart({ part: "sysvar" });
            if (generation !== sysVariablesGeneration) return;
            const part = resp.success ? resp.configValue : null;
            enabledSysVariables =
                part && "sysVariables" in part ? [...(part.sysVariables ?? [])] : [];
        } catch {
            if (generation === sysVariablesGeneration) loadingSysVariables = null;
        }
    })();
    return loadingSysVariables;
}

export function sysVariableNames(): string[] {
    return [...alwaysAvailableSysVariables(), ...(enabledSysVariables ?? [])];
}

onUserChange(() => {
    sysVariablesGeneration += 1;
    enabledSysVariables = null;
    loadingSysVariables = null;
});

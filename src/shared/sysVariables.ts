import { SysVariables } from "@/orval/tactet.schemas";
import { uiText } from "@/shared/uiText";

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

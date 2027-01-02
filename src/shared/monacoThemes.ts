import type * as monacoT from "monaco-editor";
import { useMediaQuery } from "@/shared/useMediaQuery";
import { useSession } from "@/shared/useSession";

export function defineMonacoThemes(m: typeof monacoT): void {
    const colors = {
        "editor.background": "#00000000",
        "editorGutter.background": "#00000000",
    };
    m.editor.defineTheme("tactet-light", { base: "vs", inherit: true, rules: [], colors });
    m.editor.defineTheme("tactet-dark", { base: "vs-dark", inherit: true, rules: [], colors });
}

export function useMonacoTheme(): string {
    const { theme } = useSession();
    const systemDark = useMediaQuery("(prefers-color-scheme: dark)");
    return theme === "dark" || (theme === "system" && systemDark) ? "tactet-dark" : "tactet-light";
}

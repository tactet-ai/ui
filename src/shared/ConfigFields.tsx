import type { ReactNode } from "react";

export function ConfigFields({ readOnly, children }: { readOnly: boolean; children: ReactNode }) {
    return (
        <fieldset disabled={readOnly} className="contents">
            {children}
        </fieldset>
    );
}

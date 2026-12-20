import { useEffect, useState } from "react";
import { USER_MESSAGE_KEYS } from "@/shared/userMessages";

type Property = { description?: string; default?: unknown };
type Schema = {
    components?: { schemas?: Record<string, { properties?: Record<string, Property> }> };
};

export function UserMessageHelp() {
    const [props, setProps] = useState<Record<string, Property>>({});

    useEffect(() => {
        let alive = true;
        void import("@/schema/openapi.json").then((mod) => {
            const doc = (mod.default ?? mod) as Schema;
            if (alive) setProps(doc.components?.schemas?.UserMessage?.properties ?? {});
        });
        return () => {
            alive = false;
        };
    }, []);

    return (
        <div className="space-y-2 py-1 text-left [text-wrap:pretty]">
            <p>
                Texts this agent server sends to users. Set only the keys to change; a key left out
                keeps its default. Takes effect after the agent server restarts.
            </p>
            <dl className="space-y-2">
                {USER_MESSAGE_KEYS.map((key) => (
                    <div key={key}>
                        <dt className="font-mono font-semibold">{key}</dt>
                        {props[key]?.description ? <dd>{props[key].description}</dd> : null}
                        {typeof props[key]?.default === "string" ? (
                            <dd className="opacity-80">Default: {props[key].default}</dd>
                        ) : null}
                    </div>
                ))}
            </dl>
        </div>
    );
}

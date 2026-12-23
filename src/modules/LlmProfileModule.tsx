import { useCallback, useEffect, useState } from "react";
import * as API from "@/orval/tactet";
import * as UI from "@/shared/uistate";
import { toast } from "sonner";
import type { AgentConfigPartRowModel, LlmModel } from "@/orval/tactet.schemas";
import { ProfileTable, type ProfileColumn } from "@/shared/ProfileTable";
import { errorText } from "@/shared/apiError";
import { uiText } from "@/shared/uiText";
import { useCanChangeProfiles } from "@/shared/configAccess";
import { ALL_GROUPS, groupsSummary } from "@/shared/groups";

type Row = {
    name: string;
    adapter: string;
    model: string;
    usedBy: number;
    groups: string;
};

const MAX_PROFILES = 25;

const COLUMNS: ProfileColumn<Row>[] = [
    { header: "Profile", cell: (r) => <span className="font-medium">{r.name}</span> },
    { header: "Adapter", cell: (r) => r.adapter || "—" },
    { header: "Model", cell: (r) => r.model || "—" },
    { header: "Open to", cell: (r) => <span className="block max-w-xs truncate">{r.groups}</span> },
    {
        header: "Used by",
        className: "tabular-nums",
        cell: (r) => (r.usedBy ? `${r.usedBy} agent${r.usedBy === 1 ? "" : "s"}` : "—"),
    },
];

export default function LlmProfileModule() {
    const canChange = useCanChangeProfiles();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [rows, setRows] = useState<Row[]>([]);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const resp = await API.getAgentConfigPart({ part: "llm" });
            if (!resp.success) {
                toast.error(resp.error?.message || "Failed to load LLM profiles");
                setError(resp.error?.message || "Failed to load LLM profiles");
                return;
            }
            const items = (resp.configParts ?? []) as AgentConfigPartRowModel[];
            setRows(
                items
                    .map((item) => {
                        const value = (item.configValue ?? {}) as LlmModel;
                        return {
                            name: value.name ?? "",
                            adapter: value.adapter ?? "",
                            model: value.model ?? "",
                            usedBy: (item.usedBy ?? []).length,
                            groups: groupsSummary(
                                item.groups ?? [ALL_GROUPS],
                                uiText("groups.everyone"),
                                "—",
                            ),
                        };
                    })
                    .sort((a, b) => a.name.localeCompare(b.name)),
            );
        } catch (e) {
            toast.error(errorText(e, "Failed to load LLM profiles"));
            setError(errorText(e, "Failed to load LLM profiles"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <ProfileTable<Row>
            title="LLM profiles"
            help="llm-profiles"
            items={rows}
            columns={COLUMNS}
            rowKey={(r) => r.name}
            onRowClick={(r) => UI.openSubModule("LlmProfileDetail", { name: r.name })}
            onAdd={
                canChange ? () => UI.openSubModule("LlmProfileDetail", { isNew: true }) : undefined
            }
            addLabel="Add LLM profile"
            emptyMessage={uiText("empty.llmProfiles")}
            maxRows={MAX_PROFILES}
            loading={loading}
            error={error}
        />
    );
}

import { useCallback, useEffect, useState } from "react";
import * as API from "@/orval/tactet";
import * as UI from "@/shared/uistate";
import { toast } from "sonner";
import type { AgentConfigPartRowModel, DbConnectionModel } from "@/orval/tactet.schemas";
import { ProfileTable, type ProfileColumn } from "@/shared/ProfileTable";
import { errorText } from "@/shared/apiError";
import { uiText } from "@/shared/uiText";
import { useCanChangeProfiles } from "@/shared/configAccess";
import { ALL_GROUPS, groupsSummary } from "@/shared/groups";

type Row = {
    name: string;
    connectionString: string;
    usedBy: number;
    groups: string;
};

const MAX_ROWS = 100;

const COLUMNS: ProfileColumn<Row>[] = [
    { header: "Profile", cell: (r) => <span className="font-medium">{r.name}</span> },
    {
        header: "Connection",
        cell: (r) => <span className="block max-w-xl truncate">{r.connectionString || "—"}</span>,
    },
    { header: "Open to", cell: (r) => <span className="block max-w-xs truncate">{r.groups}</span> },
    {
        header: "Used by",
        className: "tabular-nums",
        cell: (r) => (r.usedBy ? `${r.usedBy} agent${r.usedBy === 1 ? "" : "s"}` : "—"),
    },
];

export default function DbConfigModule() {
    const canChange = useCanChangeProfiles();
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [rows, setRows] = useState<Row[]>([]);

    const load = useCallback(async () => {
        try {
            setLoading(true);
            setError(null);
            const resp = await API.getAgentConfigPart({ part: "db" });
            if (!resp.success) {
                toast.error(resp.error?.message || "Failed to load database profiles");
                setError(resp.error?.message || "Failed to load database profiles");
                return;
            }
            const items = (resp.configParts ?? []) as AgentConfigPartRowModel[];
            setRows(
                items
                    .map((item) => {
                        const v = (item.configValue ?? {}) as DbConnectionModel;
                        return {
                            name: v.name ?? "",
                            connectionString: String(v.connectionString ?? ""),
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
            toast.error(errorText(e, "Failed to load database profiles"));
            setError(errorText(e, "Failed to load database profiles"));
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        void load();
    }, [load]);

    return (
        <ProfileTable<Row>
            title="Database profiles"
            help="db-profiles"
            items={rows}
            columns={COLUMNS}
            rowKey={(r) => r.name}
            onRowClick={(r) => UI.openSubModule("DbConfigDetail", { name: r.name })}
            onAdd={
                canChange ? () => UI.openSubModule("DbConfigDetail", { isNew: true }) : undefined
            }
            addLabel="Add database profile"
            emptyMessage={uiText("empty.dbProfiles")}
            maxRows={MAX_ROWS}
            loading={loading}
            error={error}
        />
    );
}

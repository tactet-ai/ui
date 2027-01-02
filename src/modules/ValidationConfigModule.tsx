import { useState, useEffect } from "react";
import * as API from "@/orval/tactet";
import { toast } from "sonner";
import { useUnsavedChanges } from "@/shared/useUnsavedChanges";
import { Card, CardHeader, CardContent } from "@/components/ui/card";
import { FieldLabel } from "@/shared/FieldLabel";
import { useFieldHelp } from "@/shared/fieldHelp";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import type { AgentValidationModel, ConfigPartResponseModel } from "@/orval/tactet.schemas";
import { ActionBar } from "@/shared/ActionBar";
import { ConfigFields } from "@/shared/ConfigFields";
import { useCanChangeConfig } from "@/shared/configAccess";
import { useSavedBaseline } from "@/shared/savedBaseline";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { UpdatedBy } from "@/shared/UpdatedBy";
import { useStampSaved } from "@/shared/savedStamp";
import { LoadFailedCard } from "@/shared/LoadFailedCard";
import { uiText } from "@/shared/uiText";

function SectionHeading({ title, hint }: { title: string; hint: string }) {
    return (
        <div className="space-y-0.5">
            <div className="text-xs font-semibold tracking-wide text-muted-foreground">{title}</div>
            <div className="text-xs text-muted-foreground/80">{hint}</div>
        </div>
    );
}

export default function ValidationConfigModule() {
    const canChange = useCanChangeConfig();
    const fh = useFieldHelp("AgentValidationModel");
    const stampSaved = useStampSaved();
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [model, setModel] = useState<ConfigPartResponseModel | null>(null);
    const [configPart, setConfigPart] = useState<AgentValidationModel>();

    const { dirty, markSaved } = useSavedBaseline(configPart);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        void (async () => {
            setLoading(true);
            try {
                const res = await API.getSystemConfigPart({ part: "validation" });
                if (!res.success) {
                    setLoadError(res.error?.message ?? "Failed to load the runtime settings.");
                    setLoading(false);
                    return;
                }
                setModel(res);
                setConfigPart(res.configValue as AgentValidationModel);
                markSaved(res.configValue as AgentValidationModel);
            } catch {
                setLoadError("Failed to load the runtime settings.");
            } finally {
                setLoading(false);
            }
        })();
    }, [markSaved, loadAttempt]);

    async function onUpdate(): Promise<boolean> {
        if (!model || !configPart) return false;

        setSaving(true);
        try {
            const res = await API.updateSystemConfigPart({
                configValue: { ...configPart, type: "validation" },
                configVersion: model.configVersion,
            });

            if (!res.success) {
                toast.error(res.error?.message ?? "Update failed.");
                return false;
            }
            setModel(stampSaved({ ...model, configValue: configPart }, res.configVersion));
            markSaved(configPart);
            toast.success(
                `Agent runtime validation checks updated. ${uiText("config.appliesToNewRuns")}`,
            );
            return true;
        } catch {
            toast.error("Update failed.");
            return false;
        } finally {
            setSaving(false);
        }
    }

    const disabled = loading || !configPart;

    const { dialog: unsavedDialog } = useUnsavedChanges({
        isDirty: () => dirty,
        onSave: !disabled ? onUpdate : undefined,
        what: "page",
    });

    if (model === null && loadError !== null) {
        return (
            <LoadFailedCard
                title="Agent runtime"
                message={loadError}
                retrying={loading}
                onRetry={() => {
                    setLoadError(null);
                    setLoading(true);
                    setLoadAttempt((n) => n + 1);
                }}
            />
        );
    }

    return (
        <Card className="w-full shadow-sm">
            <CardHeader>
                <ModuleCardTitle title="Agent runtime" />
                <UpdatedBy obj={model} />
            </CardHeader>
            <ConfigFields readOnly={!canChange}>
                <CardContent className="space-y-6">
                    <SectionHeading title="Limits" hint={uiText("help.limitsSection")} />

                    <div className="grid max-w-3xl gap-2">
                        <div className="flex items-center justify-between gap-3">
                            <FieldLabel help={fh("maxIterationLoops")} htmlFor="maxIterations">
                                Max iterations in for and while loops
                            </FieldLabel>
                            <Input
                                id="maxIterations"
                                type="number"
                                className="w-28 shrink-0"
                                min={0}
                                step={1}
                                disabled={disabled}
                                value={configPart?.maxIterationLoops ?? ""}
                                onChange={(e) =>
                                    setConfigPart((prev) =>
                                        prev
                                            ? {
                                                  ...prev,
                                                  maxIterationLoops:
                                                      e.target.value === ""
                                                          ? undefined
                                                          : Math.max(
                                                                0,
                                                                Number.parseInt(
                                                                    e.target.value,
                                                                    10,
                                                                ) || 0,
                                                            ),
                                              }
                                            : prev,
                                    )
                                }
                            />
                        </div>
                    </div>

                    <div className="grid max-w-3xl gap-2">
                        <div className="flex items-center justify-between gap-3">
                            <FieldLabel help={fh("dbMaxRows")} htmlFor="dbMaxRows">
                                Max database rows per query
                            </FieldLabel>
                            <Input
                                id="dbMaxRows"
                                type="number"
                                className="w-28 shrink-0"
                                min={0}
                                step={1}
                                disabled={disabled}
                                value={configPart?.dbMaxRows ?? ""}
                                onChange={(e) =>
                                    setConfigPart((prev) =>
                                        prev
                                            ? {
                                                  ...prev,
                                                  dbMaxRows:
                                                      e.target.value === ""
                                                          ? undefined
                                                          : Math.max(
                                                                0,
                                                                Number.parseInt(
                                                                    e.target.value,
                                                                    10,
                                                                ) || 0,
                                                            ),
                                              }
                                            : prev,
                                    )
                                }
                            />
                        </div>
                    </div>

                    <Separator />

                    <SectionHeading
                        title="Execution behavior"
                        hint={uiText("help.executionSection")}
                    />

                    <div className="grid max-w-3xl gap-2">
                        <div className="flex items-center justify-between gap-3">
                            <FieldLabel help={fh("yieldLoopsAfter")} htmlFor="yieldLoopsAfter">
                                Check runtime every (loop iterations)
                            </FieldLabel>
                            <Input
                                id="yieldLoopsAfter"
                                type="number"
                                className="w-28 shrink-0"
                                min={1}
                                step={1}
                                disabled={disabled}
                                value={configPart?.yieldLoopsAfter ?? ""}
                                onChange={(e) =>
                                    setConfigPart((prev) =>
                                        prev
                                            ? {
                                                  ...prev,
                                                  yieldLoopsAfter:
                                                      e.target.value === ""
                                                          ? undefined
                                                          : Math.max(
                                                                1,
                                                                Number.parseInt(
                                                                    e.target.value,
                                                                    10,
                                                                ) || 0,
                                                            ),
                                              }
                                            : prev,
                                    )
                                }
                            />
                        </div>
                    </div>

                    <div className="grid max-w-3xl gap-2">
                        <div className="flex items-center justify-between gap-3">
                            <FieldLabel help={fh("streamHeartbeat")} htmlFor="streamHeartbeat">
                                Stream heartbeat (sec)
                            </FieldLabel>
                            <Input
                                id="streamHeartbeat"
                                type="number"
                                className="w-28 shrink-0"
                                min={1}
                                step={1}
                                disabled={disabled}
                                value={configPart?.streamHeartbeat ?? ""}
                                onChange={(e) =>
                                    setConfigPart((prev) =>
                                        prev
                                            ? {
                                                  ...prev,
                                                  streamHeartbeat:
                                                      e.target.value === ""
                                                          ? undefined
                                                          : Math.max(
                                                                1,
                                                                Number.parseInt(
                                                                    e.target.value,
                                                                    10,
                                                                ) || 1,
                                                            ),
                                              }
                                            : prev,
                                    )
                                }
                            />
                        </div>
                    </div>
                </CardContent>
            </ConfigFields>
            {unsavedDialog}
            <ActionBar
                readOnly={!canChange}
                onUpdate={() => void onUpdate()}
                dirty={dirty}
                busy={saving}
                disabled={disabled}
            />
        </Card>
    );
}

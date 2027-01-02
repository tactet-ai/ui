import { useCallback, useEffect, useRef, useState } from "react";
import { HoverTip } from "@/shared/HoverTip";
import * as API from "@/orval/tactet";
import type {
    AgentSecretsModel,
    ConfigPartResponseModel,
    SecretConversionOptions,
    SecretSource,
    SecretTransformModel,
} from "@/orval/tactet.schemas";
import { toast } from "sonner";
import { useUnsavedWork } from "@/shared/sessionExpiry";
import * as UI from "@/shared/uistate";

import { FieldLabel } from "@/shared/FieldLabel";
import { useFieldHelp, useFieldTitle } from "@/shared/fieldHelp";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Webhook } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { UpdatedBy } from "@/shared/UpdatedBy";
import { useStampSaved } from "@/shared/savedStamp";
import { ViewOnlyButton } from "@/shared/ViewOnlyButton";
import { uiText } from "@/shared/uiText";
import { SecretNames } from "@/modules/SecretNames";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ActionBar } from "@/shared/ActionBar";
import { ConfigFields } from "@/shared/ConfigFields";
import { useCanChangeConfig } from "@/shared/configAccess";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { useUnsavedChanges } from "@/shared/useUnsavedChanges";
import { LoadFailedCard } from "@/shared/LoadFailedCard";
import { errorText } from "@/shared/apiError";

const DEFAULT_TRANSFORM: SecretTransformModel = {
    match: "[^a-zA-Z0-9]",
    replace: "_",
    convertTo: "none",
};
export default function SecretsConfigModule() {
    const canChange = useCanChangeConfig();
    const stampSaved = useStampSaved();
    const fh = useFieldHelp("AgentSecretsModel", "SecretTransformModel");
    const ft = useFieldTitle("AgentSecretsModel");
    const [res, setRes] = useState<ConfigPartResponseModel | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [loadError, setLoadError] = useState<string | null>(null);
    const loadedRef = useRef(false);

    const [version, setVersion] = useState<number | undefined>(undefined);
    const [configPart, setConfigPart] = useState<AgentSecretsModel>({});

    const dirty = res !== null && JSON.stringify(configPart) !== JSON.stringify(res.configValue);
    useUnsavedWork(() => dirty);

    const load = useCallback(async (isCurrent: () => boolean = () => true) => {
        const failed = (message: string) => {
            if (loadedRef.current) toast.error(message);
            else setLoadError(message);
        };
        try {
            const resp = await API.getSystemConfigPart({ part: "secrets" });
            if (!isCurrent()) return;
            if (!resp.success) {
                failed(resp.error?.message ?? "The secrets configuration could not be loaded.");
                return;
            }

            loadedRef.current = true;
            setLoadError(null);
            setRes(resp);
            setConfigPart(resp.configValue as AgentSecretsModel);
            setVersion(resp.configVersion);
        } catch (e) {
            if (isCurrent()) failed(errorText(e, "The secrets configuration could not be loaded."));
        } finally {
            if (isCurrent()) setLoading(false);
        }
    }, []);

    useEffect(() => {
        let isMounted = true;
        void load(() => isMounted);
        return () => {
            isMounted = false;
        };
    }, [load]);

    const onChangeReadFrom = (val: SecretSource) =>
        setConfigPart((prev) => ({ ...prev, secretSource: val }));

    const onChangeTransform = (patch: Partial<SecretTransformModel>) =>
        setConfigPart((prev) => ({ ...prev, transform: { ...prev.transform, ...patch } }));

    const transformOn = configPart.transform != null;
    const setTransformOn = (on: boolean) =>
        setConfigPart((prev) => ({ ...prev, transform: on ? DEFAULT_TRANSFORM : null }));

    const onChangeCacheMinutes = (raw: string) =>
        setConfigPart((prev) => ({ ...prev, cacheMinutes: raw === "" ? undefined : Number(raw) }));

    const update = async (): Promise<boolean> => {
        if (version === undefined) return false;
        if (configPart.cacheMinutes != null && !Number.isInteger(configPart.cacheMinutes)) {
            toast.error(uiText("validate.wholeNumbers"));
            return false;
        }
        setSaving(true);
        try {
            const value: AgentSecretsModel = { ...configPart, type: "secrets" };

            const resp = await API.updateSystemConfigPart({
                configValue: value,
                configVersion: version,
            });
            if (!resp.success) {
                toast.error(resp.error?.message ?? "Failed to update secrets configuration");
                return false;
            }

            setVersion(resp.configVersion);
            setConfigPart(value);
            setRes((prev) =>
                prev ? stampSaved({ ...prev, configValue: value }, resp.configVersion) : prev,
            );

            toast.success(uiText("config.secretsUpdated"));
            void load();
            return true;
        } catch {
            toast.error("Unable to update secrets configuration");
            return false;
        } finally {
            setSaving(false);
        }
    };

    const { dialog: unsavedDialog } = useUnsavedChanges({
        isDirty: () => dirty,
        onSave: loading ? undefined : update,
        what: "page",
    });

    if (res === null && loadError !== null) {
        return (
            <LoadFailedCard
                title="Secrets"
                message={loadError}
                retrying={loading}
                onRetry={() => {
                    setLoading(true);
                    void load();
                }}
            />
        );
    }

    return (
        <Card className="w-full">
            <CardHeader>
                <ModuleCardTitle title="Secrets" />
                <UpdatedBy obj={res} />
            </CardHeader>
            <ConfigFields readOnly={!canChange}>
                <CardContent>
                    <div className="max-w-3xl space-y-6">
                        <div className="grid gap-2">
                            <div className="flex items-center justify-between">
                                <FieldLabel help={fh("secretSource")} htmlFor="readFrom">
                                    Secrets source
                                </FieldLabel>
                            </div>
                            <Select
                                value={configPart.secretSource ?? "env"}
                                onValueChange={(v) => onChangeReadFrom(v as SecretSource)}
                                disabled={loading}
                            >
                                <SelectTrigger id="readFrom" className="w-full">
                                    <SelectValue placeholder="Select source" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="env">Environment variable</SelectItem>
                                    <SelectItem value="file">File</SelectItem>
                                    <SelectItem value="vault">Vault</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="grid gap-2">
                            <FieldLabel help={fh("cacheMinutes")} htmlFor="cacheMinutes">
                                {ft("cacheMinutes", "Cache duration (minutes)")}
                            </FieldLabel>
                            <Input
                                id="cacheMinutes"
                                type="number"
                                step={1}
                                className="max-w-48"
                                value={configPart.cacheMinutes ?? ""}
                                onChange={(e) => onChangeCacheMinutes(e.target.value)}
                                disabled={loading}
                            />
                        </div>

                        <div className="flex items-center justify-between gap-4">
                            <FieldLabel
                                help={fh("requireOnEveryServer")}
                                htmlFor="requireOnEveryServer"
                            >
                                {ft("requireOnEveryServer", "Required on every server")}
                            </FieldLabel>
                            <label className="flex items-center gap-2 text-sm">
                                <span className="text-muted-foreground">
                                    {(configPart.requireOnEveryServer ?? true) ? "On" : "Off"}
                                </span>
                                <Switch
                                    id="requireOnEveryServer"
                                    checked={configPart.requireOnEveryServer ?? true}
                                    onCheckedChange={(on) =>
                                        setConfigPart((prev) => ({
                                            ...prev,
                                            requireOnEveryServer: on,
                                        }))
                                    }
                                    disabled={loading}
                                />
                            </label>
                        </div>

                        <Separator />

                        {configPart.secretSource === "vault" ? (
                            <div>
                                <Button asChild variant="outline">
                                    <ViewOnlyButton onClick={() => UI.openModule("HooksConfig")}>
                                        <Webhook className="h-4 w-4" />
                                        {uiText("secrets.openVaultHook")}
                                    </ViewOnlyButton>
                                </Button>
                            </div>
                        ) : (
                            <div className="space-y-3">
                                <div className="flex items-center justify-between gap-4">
                                    <HoverTip
                                        tip={fh("transform") ?? uiText("help.secretTransform")}
                                    >
                                        <div className="text-sm font-medium">
                                            {ft("transform", "Name transform")}
                                        </div>
                                    </HoverTip>
                                    <label className="flex items-center gap-2 text-sm">
                                        <span className="text-muted-foreground">
                                            {transformOn ? "On" : "Off"}
                                        </span>
                                        <Switch
                                            checked={transformOn}
                                            onCheckedChange={setTransformOn}
                                            disabled={loading}
                                            aria-label={ft("transform", "Name transform")}
                                        />
                                    </label>
                                </div>

                                {transformOn ? (
                                    <>
                                        <div className="grid gap-2">
                                            <FieldLabel help={fh("match")} htmlFor="transformMatch">
                                                Match regex
                                            </FieldLabel>
                                            <Input
                                                id="transformMatch"
                                                value={configPart?.transform?.match ?? ""}
                                                onChange={(e) =>
                                                    onChangeTransform({ match: e.target.value })
                                                }
                                                placeholder="[^a-zA-Z0-9]"
                                                disabled={loading}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <FieldLabel
                                                help={fh("replace")}
                                                htmlFor="transformReplace"
                                            >
                                                Replacement
                                            </FieldLabel>
                                            <Input
                                                id="transformReplace"
                                                value={configPart?.transform?.replace ?? ""}
                                                onChange={(e) =>
                                                    onChangeTransform({ replace: e.target.value })
                                                }
                                                placeholder="_"
                                                disabled={loading}
                                            />
                                        </div>

                                        <div className="grid gap-2">
                                            <FieldLabel
                                                help={fh("convertTo")}
                                                htmlFor="transformConvertTo"
                                            >
                                                Case conversion
                                            </FieldLabel>
                                            <Select
                                                value={configPart?.transform?.convertTo ?? "none"}
                                                onValueChange={(v) =>
                                                    onChangeTransform({
                                                        convertTo: v as SecretConversionOptions,
                                                    })
                                                }
                                                disabled={loading}
                                            >
                                                <SelectTrigger
                                                    id="transformConvertTo"
                                                    className="w-full"
                                                >
                                                    <SelectValue placeholder="Select conversion" />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="upper">Uppercase</SelectItem>
                                                    <SelectItem value="lower">Lowercase</SelectItem>
                                                    <SelectItem value="none">
                                                        No conversion
                                                    </SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </>
                                ) : null}
                            </div>
                        )}
                    </div>
                </CardContent>
            </ConfigFields>
            <CardContent className="pt-6">
                <Separator className="mb-6" />
                <SecretNames
                    names={configPart.names ?? []}
                    saved={(res?.configValue as AgentSecretsModel | undefined)?.names ?? []}
                    usage={res?.secretUsage}
                    onChange={(names) => setConfigPart((prev) => ({ ...prev, names }))}
                    label={ft("names", "Secret names")}
                    help={fh("names")}
                    readOnly={!canChange}
                    disabled={loading}
                />
            </CardContent>
            <ActionBar
                readOnly={!canChange}
                onUpdate={() => void update()}
                dirty={dirty}
                busy={saving}
                disabled={loading}
            />
            {unsavedDialog}
        </Card>
    );
}

import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState, useEffect, useRef } from "react";
import { HoverTip } from "@/shared/HoverTip";
import * as API from "@/orval/tactet";
import type {
    ConfigPartResponseModel,
    EncryptionKey,
    EncryptionModel,
    EncryptionSource,
} from "@/orval/tactet.schemas";
import { toast } from "sonner";
import { useUnsavedWork } from "@/shared/sessionExpiry";

import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { FieldLabel } from "@/shared/FieldLabel";
import { useFieldHelp } from "@/shared/fieldHelp";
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
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, ChevronDown, ChevronRight, KeyRound, Webhook } from "lucide-react";
import * as UI from "@/shared/uistate";
import { UpdatedBy } from "@/shared/UpdatedBy";
import { useStampSaved } from "@/shared/savedStamp";
import { ViewOnlyButton } from "@/shared/ViewOnlyButton";
import { uiText } from "@/shared/uiText";
import { fmtLocalShort } from "@/shared/commonFuncs";
import { ENCRYPTION_KEY_NAME, matchesRule } from "@/shared/schemaRules";
import { ActionBar } from "@/shared/ActionBar";
import { ConfigFields } from "@/shared/ConfigFields";
import { useCanChangeConfig } from "@/shared/configAccess";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { useUnsavedChanges } from "@/shared/useUnsavedChanges";
import { LoadFailedCard } from "@/shared/LoadFailedCard";
import { errorText } from "@/shared/apiError";

type EncryptionKeyRow = EncryptionKey & {
    id: string;
};

const createKeyRow = (patch?: Partial<EncryptionKeyRow>): EncryptionKeyRow => ({
    id:
        typeof crypto !== "undefined" && "randomUUID" in crypto
            ? crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`,
    keyName: "",
    createdAt: Date.now(),
    ...patch,
});

const keysToRows = (keys: EncryptionKey[] | undefined | null): EncryptionKeyRow[] =>
    Array.isArray(keys) ? keys.map((key) => createKeyRow(key)) : [];

const savedKeyFields = ({ keyName, createdAt }: EncryptionKey) => ({ keyName, createdAt });

const rowsToKeys = (rows: EncryptionKeyRow[]): EncryptionKey[] =>
    rows.map(({ keyName, createdAt }) => ({
        keyName: keyName.trim(),
        createdAt,
    }));

const keyNameError = (name: string): string | null =>
    name.trim() && !matchesRule(ENCRYPTION_KEY_NAME, name)
        ? uiText("validate.encryptionKeyNameRule")
        : null;

function KeyNameError({ id, name }: { id: string; name: string }) {
    const error = keyNameError(name);
    return error ? (
        <p id={id} className="text-xs text-destructive">
            {error}
        </p>
    ) : null;
}

const formatCreatedAt = (value: number) => {
    if (!value) return "—";
    const ms = value < 10_000_000_000 ? value * 1000 : value;
    const dt = new Date(ms);
    return Number.isNaN(dt.getTime()) ? "—" : fmtLocalShort(dt);
};

export default function EncryptionModule() {
    const canChange = useCanChangeConfig();
    const stampSaved = useStampSaved();
    const fh = useFieldHelp("EncryptionModel", "EncryptionKey");
    const [res, setRes] = useState<ConfigPartResponseModel | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [version, setVersion] = useState<number | undefined>(undefined);
    const [loadError, setLoadError] = useState<string | null>(null);
    const [loadAttempt, setLoadAttempt] = useState(0);

    const [configPart, setConfigPart] = useState<EncryptionModel>({});
    const [keyRows, setKeyRows] = useState<EncryptionKeyRow[]>([]);
    const [showPreviousKeys, setShowPreviousKeys] = useState(false);

    const dirty =
        res !== null &&
        (JSON.stringify(configPart) !== JSON.stringify(res.configValue) ||
            JSON.stringify(keyRows.map(savedKeyFields)) !==
                JSON.stringify(
                    ((res.configValue as EncryptionModel | undefined)?.keys ?? []).map(
                        savedKeyFields,
                    ),
                ));
    useUnsavedWork(() => dirty);

    useEffect(() => {
        let isMounted = true;

        (async () => {
            try {
                const resp = await API.getSystemConfigPart({ part: "encryption" });
                if (!isMounted) return;
                if (!resp.success) {
                    setLoadError(
                        resp.error?.message ?? "The encryption configuration could not be loaded.",
                    );
                    return;
                }

                const loadedConfigPart = resp.configValue as EncryptionModel;

                setRes(resp);
                setConfigPart(loadedConfigPart);
                setVersion(resp.configVersion);
                setKeyRows(keysToRows(loadedConfigPart.keys));
            } catch (e) {
                if (isMounted) {
                    setLoadError(errorText(e, "The encryption configuration could not be loaded."));
                }
            } finally {
                if (isMounted) setLoading(false);
            }
        })();

        return () => {
            isMounted = false;
        };
    }, [loadAttempt]);

    const onChangeEncryptionSource = (value: EncryptionSource) => {
        setConfigPart((prev) => ({
            ...prev,
            encryptionSource: value,
        }));
    };

    const updateKeyRow = (id: string, patch: Partial<EncryptionKeyRow>) => {
        setKeyRows((prev) => prev.map((row) => (row.id === id ? { ...row, ...patch } : row)));
    };

    const addKeyRow = () => {
        setKeyRows((prev) => [
            ...prev,
            createKeyRow({
                createdAt: Date.now(),
            }),
        ]);
        setShowPreviousKeys(true);
    };

    const [removeTargetId, setRemoveTargetId] = useState<string | null>(null);
    const removeTarget = keyRows.find((row) => row.id === removeTargetId) ?? null;
    const shownRemoveTarget = useRef(removeTarget);
    if (removeTarget !== null) shownRemoveTarget.current = removeTarget;

    const removeKeyRow = (id: string) => {
        setKeyRows((prev) => prev.filter((row) => row.id !== id));
    };

    const askToRemoveKeyRow = (row: EncryptionKeyRow) => {
        if (row.keyName.trim()) setRemoveTargetId(row.id);
        else removeKeyRow(row.id);
    };

    const currentKey = keyRows.length > 0 ? keyRows[keyRows.length - 1] : null;
    const previousKeys = keyRows.slice(0, -1).reverse();

    const update = async (): Promise<boolean> => {
        if (version === undefined) return false;
        setSaving(true);

        try {
            const value: EncryptionModel = { ...configPart, type: "encryption" };

            if (value.encryptionSource === "client") {
                const trimmedRows = keyRows.filter((row) => row.keyName.trim() !== "");

                if (trimmedRows.length === 0) {
                    toast.error(uiText("validate.encryptionKeyRequired"));
                    return false;
                }

                const duplicateNames = new Set<string>();
                const seenNames = new Set<string>();

                for (const row of trimmedRows) {
                    const trimmedName = row.keyName.trim();
                    if (!trimmedName) {
                        toast.error(uiText("validate.encryptionKeyName"));
                        return false;
                    }
                    if (keyNameError(trimmedName)) {
                        toast.error(`${trimmedName}: ${keyNameError(trimmedName)}`);
                        return false;
                    }
                    if (seenNames.has(trimmedName)) {
                        duplicateNames.add(trimmedName);
                    }
                    seenNames.add(trimmedName);
                }

                if (duplicateNames.size > 0) {
                    toast.error(
                        `Duplicate encryption key names are not allowed: ${Array.from(duplicateNames).join(", ")}`,
                    );
                    return false;
                }

                value.keys = rowsToKeys(trimmedRows);
            }

            const resp = await API.updateSystemConfigPart({
                configValue: value,
                configVersion: version,
            });
            if (!resp.success) {
                toast.error(resp.error?.message ?? "Failed to update encryption configuration");
                return false;
            }

            setVersion(resp.configVersion);
            setConfigPart(value);
            setKeyRows(keysToRows(value.keys));
            setRes((prev) =>
                prev ? stampSaved({ ...prev, configValue: value }, resp.configVersion) : prev,
            );

            toast.success(uiText("config.encryptionUpdated"));
            return true;
        } catch {
            toast.error("Unable to update encryption configuration");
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
                title="Encryption"
                message={loadError}
                retrying={loading}
                onRetry={() => {
                    setLoading(true);
                    setLoadAttempt((n) => n + 1);
                }}
            />
        );
    }

    return (
        <Card className="w-full">
            <CardHeader>
                <ModuleCardTitle title="Encryption" />
                <UpdatedBy obj={res} />
            </CardHeader>
            <ConfigFields readOnly={!canChange}>
                <CardContent>
                    <div className="max-w-3xl space-y-6">
                        <div className="grid gap-2">
                            <FieldLabel help={fh("encryptionSource")} htmlFor="encryptionSource">
                                Encryption source
                            </FieldLabel>
                            <Select
                                value={configPart.encryptionSource ?? "cloud"}
                                onValueChange={(v) =>
                                    onChangeEncryptionSource(v as EncryptionSource)
                                }
                                disabled={loading}
                            >
                                <SelectTrigger id="encryptionSource" className="w-full">
                                    <SelectValue placeholder="Select encryption source" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cloud">Cloud service</SelectItem>
                                    <SelectItem value="client">Client</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        {configPart.encryptionSource === "client" && (
                            <>
                                <Separator />

                                <div>
                                    <Button asChild variant="outline">
                                        <ViewOnlyButton
                                            onClick={() => UI.openModule("HooksConfig")}
                                        >
                                            <Webhook className="h-4 w-4" />
                                            {uiText("encryption.openKeyHook")}
                                        </ViewOnlyButton>
                                    </Button>
                                </div>

                                <Separator />

                                <div className="space-y-4">
                                    <div className="flex items-start justify-between gap-4">
                                        <div>
                                            <HoverTip tip="The most recent key is treated as the current key. Older key IDs are retained for reference, as they would be required to decrypt data that was encrypted using them.">
                                                <div className="w-fit text-sm font-medium">
                                                    Encryption keys
                                                </div>
                                            </HoverTip>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={addKeyRow}
                                            disabled={loading}
                                        >
                                            <Plus className="h-4 w-4" />
                                            Add key
                                        </Button>
                                    </div>

                                    {currentKey ? (
                                        <Card className="border-border/70 bg-card/50 shadow-sm">
                                            <CardContent className="space-y-4 pt-5">
                                                <div className="flex items-center justify-between gap-3">
                                                    <div className="flex items-center gap-2">
                                                        <KeyRound className="h-4 w-4 text-muted-foreground" />
                                                        <div className="text-sm font-medium">
                                                            Current key
                                                        </div>
                                                    </div>
                                                    <Badge variant="secondary">Current</Badge>
                                                </div>

                                                <div className="grid gap-2">
                                                    <FieldLabel
                                                        help={fh("keyName")}
                                                        htmlFor={`key-${currentKey.id}`}
                                                    >
                                                        Key name
                                                    </FieldLabel>
                                                    <Input
                                                        id={`key-${currentKey.id}`}
                                                        value={currentKey.keyName}
                                                        onChange={(e) =>
                                                            updateKeyRow(currentKey.id, {
                                                                keyName: e.target.value,
                                                            })
                                                        }
                                                        placeholder="client-key-v1"
                                                        maxLength={ENCRYPTION_KEY_NAME.maxLength}
                                                        aria-invalid={
                                                            !!keyNameError(currentKey.keyName)
                                                        }
                                                        aria-describedby={`key-${currentKey.id}-error`}
                                                        disabled={loading}
                                                        autoComplete="off"
                                                    />
                                                    <KeyNameError
                                                        id={`key-${currentKey.id}-error`}
                                                        name={currentKey.keyName}
                                                    />
                                                </div>

                                                <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
                                                    <span>
                                                        Created:{" "}
                                                        {formatCreatedAt(currentKey.createdAt)}
                                                    </span>
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="icon"
                                                        onClick={() =>
                                                            askToRemoveKeyRow(currentKey)
                                                        }
                                                        disabled={loading}
                                                        aria-label="Remove current key"
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                    </Button>
                                                </div>
                                            </CardContent>
                                        </Card>
                                    ) : (
                                        <div className="rounded-xl border border-dashed border-muted-foreground/30 px-4 py-6 text-sm text-muted-foreground">
                                            {uiText("empty.encryptionKeys")}
                                        </div>
                                    )}

                                    {previousKeys.length > 0 && (
                                        <div className="space-y-3">
                                            <Button
                                                asChild
                                                variant="ghost"
                                                className="px-0 hover:bg-transparent"
                                            >
                                                <ViewOnlyButton
                                                    aria-expanded={showPreviousKeys}
                                                    onClick={() =>
                                                        setShowPreviousKeys((prev) => !prev)
                                                    }
                                                >
                                                    {showPreviousKeys ? (
                                                        <ChevronDown className="mr-1 h-4 w-4" />
                                                    ) : (
                                                        <ChevronRight className="mr-1 h-4 w-4" />
                                                    )}
                                                    {showPreviousKeys
                                                        ? "Hide previous keys"
                                                        : `Show previous keys (${previousKeys.length})`}
                                                </ViewOnlyButton>
                                            </Button>

                                            {showPreviousKeys && (
                                                <div className="space-y-3">
                                                    {previousKeys.map((row, idx) => (
                                                        <Card
                                                            key={row.id}
                                                            className="border-border/60 bg-background/60 shadow-sm"
                                                        >
                                                            <CardContent className="space-y-4 pt-5">
                                                                <div className="flex items-center justify-between gap-3">
                                                                    <div className="text-sm font-medium">
                                                                        Previous key{" "}
                                                                        {previousKeys.length - idx}
                                                                    </div>
                                                                    <Button
                                                                        type="button"
                                                                        variant="ghost"
                                                                        size="icon"
                                                                        onClick={() =>
                                                                            askToRemoveKeyRow(row)
                                                                        }
                                                                        disabled={loading}
                                                                        aria-label={`Remove previous key ${previousKeys.length - idx}`}
                                                                    >
                                                                        <Trash2 className="h-4 w-4" />
                                                                    </Button>
                                                                </div>

                                                                <div className="grid gap-2">
                                                                    <FieldLabel
                                                                        help={fh("keyName")}
                                                                        htmlFor={`key-${row.id}`}
                                                                    >
                                                                        Key name
                                                                    </FieldLabel>
                                                                    <Input
                                                                        id={`key-${row.id}`}
                                                                        value={row.keyName}
                                                                        onChange={(e) =>
                                                                            updateKeyRow(row.id, {
                                                                                keyName:
                                                                                    e.target.value,
                                                                            })
                                                                        }
                                                                        placeholder="client-key-v0"
                                                                        maxLength={
                                                                            ENCRYPTION_KEY_NAME.maxLength
                                                                        }
                                                                        aria-invalid={
                                                                            !!keyNameError(
                                                                                row.keyName,
                                                                            )
                                                                        }
                                                                        aria-describedby={`key-${row.id}-error`}
                                                                        disabled={loading}
                                                                        autoComplete="off"
                                                                    />
                                                                    <KeyNameError
                                                                        id={`key-${row.id}-error`}
                                                                        name={row.keyName}
                                                                    />
                                                                </div>

                                                                <div className="text-xs text-muted-foreground">
                                                                    Created:{" "}
                                                                    {formatCreatedAt(row.createdAt)}
                                                                </div>
                                                            </CardContent>
                                                        </Card>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </>
                        )}
                    </div>
                </CardContent>
            </ConfigFields>
            <ActionBar
                readOnly={!canChange}
                onUpdate={() => void update()}
                dirty={dirty}
                busy={saving}
                disabled={loading}
            />
            <AlertDialog
                open={removeTarget !== null}
                onOpenChange={(open) => !open && setRemoveTargetId(null)}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>
                            Remove “{shownRemoveTarget.current?.keyName.trim()}”?
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                            {uiText("encryption.removeKey")}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction
                            onClick={() => {
                                if (removeTargetId) removeKeyRow(removeTargetId);
                                setRemoveTargetId(null);
                            }}
                        >
                            Remove
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
            {unsavedDialog}
        </Card>
    );
}

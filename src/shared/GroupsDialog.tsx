import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { GroupPicker } from "@/shared/GroupPicker";
import { sameGroups, type AccountGroups } from "@/shared/groups";

export function GroupsDialog({
    open,
    onClose,
    title,
    description,
    initial,
    account,
    allLabel,
    noneLabel,
    max,
    allowEmpty = true,
    saveAlways = false,
    onSave,
}: {
    open: boolean;
    onClose: () => void;
    title: string;
    description?: ReactNode;
    initial: readonly string[];
    account: Pick<AccountGroups, "groups" | "loading" | "error">;
    allLabel: string;
    noneLabel: string;
    max?: number;
    allowEmpty?: boolean;
    saveAlways?: boolean;
    onSave: (groups: string[]) => Promise<boolean>;
}) {
    const [value, setValue] = useState<string[]>([...initial]);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (open) setValue([...initial]);
    }, [open]);

    const unchanged = !saveAlways && sameGroups(value, initial);
    const blocked = !allowEmpty && value.length === 0;

    const save = async () => {
        setSaving(true);
        try {
            if (await onSave(value)) onClose();
        } finally {
            setSaving(false);
        }
    };

    return (
        <Dialog
            open={open}
            onOpenChange={(next) => {
                if (!next && !saving) onClose();
            }}
        >
            <DialogContent
                onInteractOutside={(e) => e.preventDefault()}
                className="sm:max-w-[480px]"
            >
                <DialogHeader>
                    <DialogTitle className="pr-10">{title}</DialogTitle>
                    {description ? <DialogDescription>{description}</DialogDescription> : null}
                </DialogHeader>
                <div className="space-y-1.5">
                    <Label htmlFor="groups-dialog-picker">Groups</Label>
                    <GroupPicker
                        id="groups-dialog-picker"
                        value={value}
                        onChange={setValue}
                        options={account.groups}
                        loading={account.loading}
                        error={account.error}
                        allLabel={allLabel}
                        noneLabel={noneLabel}
                        max={max}
                        disabled={saving}
                    />
                </div>
                <DialogFooter>
                    <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
                        Cancel
                    </Button>
                    <Button
                        type="button"
                        variant="outline"
                        onClick={() => void save()}
                        disabled={saving || unchanged || blocked}
                    >
                        {saving ? "Saving…" : "Save"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}

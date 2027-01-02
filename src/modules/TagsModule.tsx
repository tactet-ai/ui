import { useRef, useState } from "react";
import * as API from "@/orval/tactet";
import type { TagModel, TagsResponseModel } from "@/orval/tactet.schemas";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Dialog,
    DialogContent,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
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
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { LoadFailedCard } from "@/shared/LoadFailedCard";
import { resetPagedList } from "@/shared/pagedList";
import { errorText } from "@/shared/apiError";
import { useCanChangeConfig } from "@/shared/configAccess";
import { MAX_LENGTHS } from "@/shared/schemaRules";
import { DEFAULT_TAG, tagNameError, useAccountTags } from "@/shared/tags";
import { uiText } from "@/shared/uiText";

type Editing = { name: string; newName: string; label: string; description: string };

export default function TagsModule() {
    const canChange = useCanChangeConfig();
    const { tags, loading, error, reload, setTags } = useAccountTags();
    const [busy, setBusy] = useState(false);
    const [newName, setNewName] = useState("");
    const [newLabel, setNewLabel] = useState("");
    const [newDescription, setNewDescription] = useState("");
    const [editing, setEditing] = useState<Editing | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
    const shownDeleteTarget = useRef(deleteTarget);
    if (deleteTarget !== null) shownDeleteTarget.current = deleteTarget;

    const call = async (
        request: () => Promise<TagsResponseModel>,
        failure: string,
    ): Promise<boolean> => {
        setBusy(true);
        try {
            const resp = await request();
            if (!resp.success) {
                toast.error(resp.error?.message || failure);
                return false;
            }
            setTags(resp.tags ?? []);
            return true;
        } catch (e) {
            toast.error(errorText(e, failure));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const addError = newName.trim() ? tagNameError(newName, tags) : null;

    const onAdd = async () => {
        if (!newName.trim() || addError) return;
        const tag: TagModel = {
            name: newName.trim(),
            label: newLabel.trim(),
            description: newDescription.trim(),
        };
        const ok = await call(() => API.createTags({ tags: [tag] }), "Failed to add the tag");
        if (!ok) return;
        setNewName("");
        setNewLabel("");
        setNewDescription("");
        toast.success("Tag added");
    };

    const editedTag = editing ? tags.find((tag) => tag.name === editing.name) : undefined;
    const renaming = !!editing && editing.newName.trim() !== editing.name;
    const renameError =
        editing && renaming
            ? tagNameError(
                  editing.newName,
                  tags.filter((tag) => tag.name !== editing.name),
              )
            : null;
    const detailsChanged =
        !!editing &&
        (editing.label.trim() !== (editedTag?.label ?? "") ||
            editing.description.trim() !== (editedTag?.description ?? ""));

    const onSaveEdit = async () => {
        if (!editing || renameError || (!renaming && !detailsChanged)) return;
        let name = editing.name;
        if (renaming) {
            const to = editing.newName.trim();
            const renamed = await call(
                () => API.renameTag({ name, newName: to }),
                "Failed to rename the tag",
            );
            if (!renamed) return;
            name = to;
            setEditing({ ...editing, name });
            resetPagedList("agents");
            resetPagedList("drafts");
        }
        if (detailsChanged) {
            const saved = await call(
                () =>
                    API.updateTag({
                        name,
                        label: editing.label.trim(),
                        description: editing.description.trim(),
                    }),
                "Failed to update the tag",
            );
            if (!saved) return;
        }
        setEditing(null);
        toast.success("Tag updated");
    };

    const onDelete = async () => {
        if (deleteTarget === null) return;
        const name = deleteTarget;
        setDeleteTarget(null);
        const ok = await call(() => API.deleteTag({ name }), "Failed to delete the tag");
        if (!ok) return;
        resetPagedList("agents");
        resetPagedList("drafts");
        toast.success("Tag deleted");
    };

    if (error && tags.length === 0) {
        return <LoadFailedCard title="Tags" message={error} onRetry={() => void reload()} />;
    }

    return (
        <Card className="w-full shadow-sm">
            <CardHeader>
                <ModuleCardTitle title="Tags" />
            </CardHeader>

            <CardContent className="space-y-6">
                {canChange ? (
                    <form
                        className="max-w-3xl space-y-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void onAdd();
                        }}
                    >
                        <div className="grid gap-3 sm:grid-cols-2">
                            <div className="space-y-1">
                                <Label htmlFor="new-tag-name">New tag</Label>
                                <Input
                                    id="new-tag-name"
                                    value={newName}
                                    onChange={(e) => setNewName(e.target.value)}
                                    placeholder={uiText("placeholder.newTag")}
                                    maxLength={MAX_LENGTHS.AGENT_TAG.max}
                                    autoComplete="off"
                                    spellCheck={false}
                                    aria-invalid={addError ? true : undefined}
                                    aria-describedby="new-tag-hint"
                                />
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="new-tag-label">Label (optional)</Label>
                                <Input
                                    id="new-tag-label"
                                    value={newLabel}
                                    onChange={(e) => setNewLabel(e.target.value)}
                                    maxLength={MAX_LENGTHS.TAG_LABEL.max}
                                    autoComplete="off"
                                />
                            </div>
                        </div>
                        <div className="space-y-1">
                            <Label htmlFor="new-tag-description">Description (optional)</Label>
                            <Input
                                id="new-tag-description"
                                value={newDescription}
                                onChange={(e) => setNewDescription(e.target.value)}
                                maxLength={MAX_LENGTHS.TAG_DESCRIPTION.max}
                                autoComplete="off"
                            />
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={busy || !newName.trim() || !!addError}
                            >
                                <Plus className="h-4 w-4" />
                                Add
                            </Button>
                            <div
                                id="new-tag-hint"
                                className={
                                    addError
                                        ? "text-xs text-destructive"
                                        : "text-xs text-muted-foreground"
                                }
                            >
                                {addError ?? uiText("tags.addHint")}
                            </div>
                        </div>
                    </form>
                ) : (
                    <p className="text-sm text-muted-foreground">{uiText("tags.readOnly")}</p>
                )}

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Tag</TableHead>
                            <TableHead>Label</TableHead>
                            <TableHead>Description</TableHead>
                            {canChange ? (
                                <TableHead className="w-px text-right">
                                    <span className="sr-only">Actions</span>
                                </TableHead>
                            ) : null}
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading && tags.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={canChange ? 4 : 3}
                                    className="py-8 text-center text-sm text-muted-foreground"
                                >
                                    Loading…
                                </TableCell>
                            </TableRow>
                        ) : (
                            tags.map((tag) => (
                                <TableRow key={tag.name}>
                                    <TableCell className="font-mono text-sm font-medium">
                                        {tag.name}
                                        {tag.name === DEFAULT_TAG ? (
                                            <span className="ml-2 font-sans text-xs font-normal text-muted-foreground">
                                                Default
                                            </span>
                                        ) : null}
                                    </TableCell>
                                    <TableCell className="break-words whitespace-normal">
                                        {tag.label || "—"}
                                    </TableCell>
                                    <TableCell className="break-words whitespace-normal text-muted-foreground">
                                        {tag.description || "—"}
                                    </TableCell>
                                    {canChange ? (
                                        <TableCell className="text-right">
                                            <div className="flex justify-end gap-1">
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="sm"
                                                    disabled={busy}
                                                    aria-label={`Edit ${tag.name}`}
                                                    onClick={() =>
                                                        setEditing({
                                                            name: tag.name,
                                                            newName: tag.name,
                                                            label: tag.label ?? "",
                                                            description: tag.description ?? "",
                                                        })
                                                    }
                                                >
                                                    <Pencil className="h-4 w-4" />
                                                    Edit
                                                </Button>
                                                {tag.name === DEFAULT_TAG ? null : (
                                                    <Button
                                                        type="button"
                                                        variant="ghost"
                                                        size="sm"
                                                        className="text-destructive hover:text-destructive"
                                                        disabled={busy}
                                                        aria-label={`Delete ${tag.name}`}
                                                        onClick={() => setDeleteTarget(tag.name)}
                                                    >
                                                        <Trash2 className="h-4 w-4" />
                                                        Delete
                                                    </Button>
                                                )}
                                            </div>
                                        </TableCell>
                                    ) : null}
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>
            </CardContent>

            <Dialog
                open={editing !== null}
                onOpenChange={(open) => {
                    if (!open && !busy) setEditing(null);
                }}
            >
                <DialogContent
                    onInteractOutside={(e) => e.preventDefault()}
                    className="sm:max-w-[520px]"
                >
                    <DialogHeader>
                        <DialogTitle className="pr-10">Edit tag</DialogTitle>
                    </DialogHeader>
                    {editing ? (
                        <form
                            className="grid gap-4"
                            onSubmit={(e) => {
                                e.preventDefault();
                                void onSaveEdit();
                            }}
                        >
                            <div className="space-y-1">
                                <Label htmlFor="edit-tag-name">Name</Label>
                                <Input
                                    id="edit-tag-name"
                                    value={editing.newName}
                                    onChange={(e) =>
                                        setEditing({ ...editing, newName: e.target.value })
                                    }
                                    maxLength={MAX_LENGTHS.AGENT_TAG.max}
                                    disabled={editing.name === DEFAULT_TAG}
                                    autoComplete="off"
                                    spellCheck={false}
                                    aria-invalid={renameError ? true : undefined}
                                />
                                <div
                                    className={
                                        renameError
                                            ? "text-xs text-destructive"
                                            : "text-xs text-muted-foreground"
                                    }
                                >
                                    {renameError ??
                                        (editing.name === DEFAULT_TAG
                                            ? uiText("tags.defaultNote")
                                            : uiText("tags.renameHint"))}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit-tag-label">Label</Label>
                                <Input
                                    id="edit-tag-label"
                                    value={editing.label}
                                    onChange={(e) =>
                                        setEditing({ ...editing, label: e.target.value })
                                    }
                                    maxLength={MAX_LENGTHS.TAG_LABEL.max}
                                    autoComplete="off"
                                />
                                <div className="text-xs text-muted-foreground">
                                    {uiText("tags.labelHint")}
                                </div>
                            </div>
                            <div className="space-y-1">
                                <Label htmlFor="edit-tag-description">Description</Label>
                                <Textarea
                                    id="edit-tag-description"
                                    value={editing.description}
                                    onChange={(e) =>
                                        setEditing({ ...editing, description: e.target.value })
                                    }
                                    maxLength={MAX_LENGTHS.TAG_DESCRIPTION.max}
                                    className="min-h-[72px]"
                                />
                            </div>
                            <DialogFooter>
                                <Button
                                    type="submit"
                                    variant="outline"
                                    disabled={
                                        busy || !!renameError || (!renaming && !detailsChanged)
                                    }
                                >
                                    {busy ? "Saving…" : "Save"}
                                </Button>
                            </DialogFooter>
                        </form>
                    ) : null}
                </DialogContent>
            </Dialog>

            <AlertDialog
                open={deleteTarget !== null}
                onOpenChange={(open) => {
                    if (!open) setDeleteTarget(null);
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete this tag?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {shownDeleteTarget.current} will be deleted. {uiText("tags.deleteNote")}
                        </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                        <AlertDialogAction variant="destructive" onClick={() => void onDelete()}>
                            Delete
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Card>
    );
}

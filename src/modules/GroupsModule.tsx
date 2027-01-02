import { useMemo, useRef, useState } from "react";
import * as API from "@/orval/tactet";
import type { GroupsResponseModel } from "@/orval/tactet.schemas";
import { toast } from "sonner";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { LoadFailedCard } from "@/shared/LoadFailedCard";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { Pager } from "@/shared/Pager";
import { resetPagedList, useClientPaging } from "@/shared/pagedList";
import { errorText } from "@/shared/apiError";
import { uiText } from "@/shared/uiText";
import {
    GROUP_NAME_MAX,
    MAX_GROUPS_PER_CREATE,
    groupNameError,
    parseGroupNames,
    useAccountGroups,
} from "@/shared/groups";

const FILTER_FROM = 8;
const PAGE_SIZE = 25;

export default function GroupsModule() {
    const { groups, loading, error, reload, setGroups } = useAccountGroups();
    const [busy, setBusy] = useState(false);
    const [addText, setAddText] = useState("");
    const [renameTarget, setRenameTarget] = useState<string | null>(null);
    const [renameText, setRenameText] = useState("");
    const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
    const shownDeleteTarget = useRef(deleteTarget);
    if (deleteTarget !== null) shownDeleteTarget.current = deleteTarget;
    const [filter, setFilter] = useState("");
    const needle = filter.trim().toLowerCase();
    const shown = useMemo(
        () => (needle ? groups.filter((g) => g.toLowerCase().includes(needle)) : groups),
        [groups, needle],
    );
    const paging = useClientPaging("groups", shown, { pageSize: PAGE_SIZE });

    const newNames = parseGroupNames(addText);
    const addError =
        newNames.length > MAX_GROUPS_PER_CREATE
            ? `Add at most ${MAX_GROUPS_PER_CREATE} groups at a time.`
            : (newNames.map(groupNameError).find(Boolean) ??
              (newNames.some((name) => groups.includes(name))
                  ? "A group with this name already exists."
                  : null));

    const call = async (
        request: () => Promise<GroupsResponseModel>,
        failure: string,
    ): Promise<boolean> => {
        setBusy(true);
        try {
            const resp = await request();
            if (!resp.success) {
                toast.error(resp.error?.message || failure);
                return false;
            }
            setGroups(resp.groups ?? []);
            return true;
        } catch (e) {
            toast.error(errorText(e, failure));
            return false;
        } finally {
            setBusy(false);
        }
    };

    const onAdd = async () => {
        if (newNames.length === 0 || addError) return;
        const ok = await call(
            () => API.createGroups({ groups: newNames }),
            "Failed to add the groups",
        );
        if (!ok) return;
        setAddText("");
        toast.success(newNames.length === 1 ? "Group added" : `${newNames.length} groups added`);
    };

    const renameTo = renameText.trim();
    const renameError =
        renameTarget === null || renameTo === renameTarget
            ? null
            : (groupNameError(renameText) ??
              (groups.includes(renameTo) ? "A group with this name already exists." : null));

    const onRename = async () => {
        if (renameTarget === null || renameError || renameTo === renameTarget) return;
        const ok = await call(
            () => API.renameGroup({ name: renameTarget, newName: renameTo }),
            "Failed to rename the group",
        );
        if (!ok) return;
        resetPagedList("users");
        setRenameTarget(null);
        toast.success("Group renamed");
    };

    const onDelete = async () => {
        if (deleteTarget === null) return;
        const name = deleteTarget;
        setDeleteTarget(null);
        const ok = await call(() => API.deleteGroup({ name }), "Failed to delete the group");
        if (!ok) return;
        resetPagedList("users");
        toast.success("Group deleted");
    };

    if (error !== null && groups.length === 0) {
        return (
            <LoadFailedCard
                title="Groups"
                message={error}
                retrying={loading}
                onRetry={() => void reload()}
            />
        );
    }

    return (
        <Card className="w-full shadow-sm">
            <CardHeader>
                <ModuleCardTitle title="Groups" />
            </CardHeader>

            <CardContent className="space-y-6">
                <form
                    className="max-w-3xl space-y-2"
                    onSubmit={(e) => {
                        e.preventDefault();
                        void onAdd();
                    }}
                >
                    <Label htmlFor="new-groups">New groups</Label>
                    <div className="flex flex-wrap items-start gap-2">
                        <Input
                            id="new-groups"
                            value={addText}
                            onChange={(e) => setAddText(e.target.value)}
                            placeholder={uiText("placeholder.newGroups")}
                            autoComplete="off"
                            className="min-w-[min(16rem,100%)] flex-1"
                            aria-invalid={addError ? true : undefined}
                        />
                        <Button
                            type="submit"
                            variant="outline"
                            disabled={busy || newNames.length === 0 || !!addError}
                        >
                            <Plus className="h-4 w-4" />
                            Add
                        </Button>
                    </div>
                    <div
                        className={
                            addError ? "text-xs text-destructive" : "text-xs text-muted-foreground"
                        }
                    >
                        {addError ?? uiText("groups.addHint")}
                    </div>
                </form>

                {groups.length >= FILTER_FROM || filter ? (
                    <div className="flex flex-wrap items-center gap-3">
                        <Input
                            value={filter}
                            onChange={(e) => {
                                setFilter(e.target.value);
                                paging.first();
                            }}
                            placeholder="Filter groups"
                            aria-label="Filter groups"
                            className="w-64"
                        />
                        <span className="text-xs text-muted-foreground">
                            {needle
                                ? `${shown.length} of ${groups.length} groups`
                                : `${groups.length} groups`}
                        </span>
                    </div>
                ) : null}

                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Group</TableHead>
                            <TableHead className="w-px text-right">
                                <span className="sr-only">Actions</span>
                            </TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {loading || error || shown.length === 0 ? (
                            <TableRow>
                                <TableCell
                                    colSpan={2}
                                    className={
                                        "py-8 text-center text-sm whitespace-normal " +
                                        (error ? "text-destructive" : "text-muted-foreground")
                                    }
                                >
                                    {loading
                                        ? "Loading…"
                                        : (error ??
                                          (groups.length === 0
                                              ? uiText("empty.groups")
                                              : uiText("empty.filtered")))}
                                </TableCell>
                            </TableRow>
                        ) : (
                            paging.rows.map((name) => (
                                <TableRow key={name}>
                                    <TableCell className="font-medium break-words whitespace-normal">
                                        {name}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        <div className="flex justify-end gap-1">
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                disabled={busy}
                                                onClick={() => {
                                                    setRenameText(name);
                                                    setRenameTarget(name);
                                                }}
                                            >
                                                <Pencil className="h-4 w-4" />
                                                Rename
                                            </Button>
                                            <Button
                                                type="button"
                                                variant="ghost"
                                                size="sm"
                                                className="text-destructive hover:text-destructive"
                                                disabled={busy}
                                                onClick={() => setDeleteTarget(name)}
                                            >
                                                <Trash2 className="h-4 w-4" />
                                                Delete
                                            </Button>
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ))
                        )}
                    </TableBody>
                </Table>

                {shown.length > PAGE_SIZE ? (
                    <Pager
                        page={paging.page}
                        pageCount={paging.pageCount}
                        total={paging.total}
                        totalLabel="groups"
                        hasMore={paging.hasMore}
                        loading={loading}
                        onFirst={paging.first}
                        onPrev={paging.prev}
                        onNext={() => void paging.next()}
                        onLast={paging.last}
                    />
                ) : null}
            </CardContent>

            <Dialog
                open={renameTarget !== null}
                onOpenChange={(open) => {
                    if (!open && !busy) setRenameTarget(null);
                }}
            >
                <DialogContent
                    onInteractOutside={(e) => e.preventDefault()}
                    className="sm:max-w-[480px]"
                >
                    <DialogHeader>
                        <DialogTitle className="pr-10">Rename group</DialogTitle>
                    </DialogHeader>
                    <form
                        className="grid gap-3"
                        onSubmit={(e) => {
                            e.preventDefault();
                            void onRename();
                        }}
                    >
                        <div className="space-y-1">
                            <Label htmlFor="rename-group">New name</Label>
                            <Input
                                id="rename-group"
                                value={renameText}
                                onChange={(e) => setRenameText(e.target.value)}
                                maxLength={GROUP_NAME_MAX}
                                autoComplete="off"
                                aria-invalid={renameError ? true : undefined}
                            />
                            <div
                                className={
                                    renameError
                                        ? "text-xs text-destructive"
                                        : "text-xs text-muted-foreground"
                                }
                            >
                                {renameError ?? uiText("groups.renameHint")}
                            </div>
                        </div>
                        <DialogFooter>
                            <Button
                                type="submit"
                                variant="outline"
                                disabled={busy || !!renameError || renameTo === renameTarget}
                            >
                                Rename
                            </Button>
                        </DialogFooter>
                    </form>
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
                        <AlertDialogTitle>Delete this group?</AlertDialogTitle>
                        <AlertDialogDescription>
                            {shownDeleteTarget.current} will be deleted.{" "}
                            {uiText("groups.deleteNote")}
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

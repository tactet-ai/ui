import { FieldLabel } from "@/shared/FieldLabel";
import { GroupPicker } from "@/shared/GroupPicker";
import { useAccountGroups } from "@/shared/groups";
import { uiText } from "@/shared/uiText";

export function ProfileGroups({
    id,
    value,
    onChange,
    disabled,
}: {
    id: string;
    value: string[];
    onChange: (groups: string[]) => void;
    disabled?: boolean;
}) {
    const account = useAccountGroups();
    return (
        <div className="grid gap-2">
            <FieldLabel htmlFor={id} help={uiText("groups.profileHelp")}>
                Open to
            </FieldLabel>
            <GroupPicker
                id={id}
                value={value}
                onChange={onChange}
                options={account.groups}
                loading={account.loading}
                error={account.error}
                allLabel={uiText("groups.everyone")}
                noneLabel={uiText("groups.choose")}
                disabled={disabled}
            />
            {value.length === 0 ? (
                <p className="text-xs text-destructive">{uiText("groups.needOne")}</p>
            ) : null}
        </div>
    );
}

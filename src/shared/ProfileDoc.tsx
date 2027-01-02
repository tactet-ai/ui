import { FieldLabel } from "@/shared/FieldLabel";
import { Textarea } from "@/components/ui/textarea";
import { uiText } from "@/shared/uiText";

export const PROFILE_DOC_MAX = 500;

export function ProfileDoc({
    id,
    value,
    onChange,
    help,
    disabled,
    placeholder = uiText("help.profileDocUse"),
}: {
    id: string;
    value: string;
    onChange: (next: string) => void;
    help?: string;
    disabled?: boolean;
    placeholder?: string;
}) {
    return (
        <div className="grid gap-2">
            <FieldLabel help={help} htmlFor={id}>
                Documentation <span className="font-normal text-muted-foreground">(optional)</span>
            </FieldLabel>
            <Textarea
                id={id}
                rows={2}
                value={value}
                disabled={disabled}
                maxLength={PROFILE_DOC_MAX}
                onChange={(e) => onChange(e.target.value)}
                placeholder={placeholder}
                className="max-w-3xl"
            />
        </div>
    );
}

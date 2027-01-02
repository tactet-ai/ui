import type { TagModel } from "@/orval/tactet.schemas";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { isListedTag, tagLabel, tagOptions } from "@/shared/tags";
import { uiText } from "@/shared/uiText";

export function TagSelect({
    id,
    value,
    onChange,
    tags,
    loading,
    disabled,
    label,
    className = "h-7 w-44 text-xs",
}: {
    id?: string;
    value: string;
    onChange: (name: string) => void;
    tags: readonly TagModel[];
    loading?: boolean;
    disabled?: boolean;
    label: string;
    className?: string;
}) {
    const options = tagOptions(tags, value);
    return (
        <Select value={value} onValueChange={onChange} disabled={disabled || loading}>
            <SelectTrigger id={id} aria-label={label} className={className}>
                <SelectValue placeholder={loading ? "Loading…" : "Choose a tag"}>
                    {value}
                </SelectValue>
            </SelectTrigger>
            <SelectContent>
                {options.map((tag) => {
                    const listed = loading || isListedTag(tags, tag.name);
                    const shown = tagLabel(tag);
                    return (
                        <SelectItem key={tag.name} value={tag.name}>
                            <span className="flex flex-col text-left">
                                <span>
                                    {tag.name}
                                    {shown !== tag.name ? ` · ${shown}` : ""}
                                </span>
                                {listed ? null : (
                                    <span className="text-xs text-muted-foreground">
                                        {uiText("tags.notListed")}
                                    </span>
                                )}
                            </span>
                        </SelectItem>
                    );
                })}
            </SelectContent>
        </Select>
    );
}

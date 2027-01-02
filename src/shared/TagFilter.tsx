import type { TagModel } from "@/orval/tactet.schemas";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { tagFilterOptions, tagLabel } from "@/shared/tags";
import { uiText } from "@/shared/uiText";

const ALL = "__all";

export function TagFilter({
    value,
    onChange,
    tags,
    inUse,
    className = "w-48",
}: {
    value: string;
    onChange: (name: string) => void;
    tags: readonly TagModel[];
    inUse: readonly (string | null | undefined)[];
    className?: string;
}) {
    const options = tagFilterOptions(tags, inUse, value);
    return (
        <Select value={value || ALL} onValueChange={(next) => onChange(next === ALL ? "" : next)}>
            <SelectTrigger aria-label={uiText("tags.filterLabel")} className={className}>
                <SelectValue>{value || uiText("tags.filterAll")}</SelectValue>
            </SelectTrigger>
            <SelectContent>
                <SelectItem value={ALL}>{uiText("tags.filterAll")}</SelectItem>
                {options.map((tag) => {
                    const shown = tagLabel(tag);
                    return (
                        <SelectItem key={tag.name} value={tag.name}>
                            {tag.name}
                            {shown !== tag.name ? ` · ${shown}` : ""}
                        </SelectItem>
                    );
                })}
            </SelectContent>
        </Select>
    );
}

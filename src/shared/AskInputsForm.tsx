import { useEffect, useMemo, useState } from "react";
import { CircleCheck } from "lucide-react";
import type { AskInputModel } from "@/orval/tactet.schemas";
import {
    blockKey,
    flattenAskBlocks,
    initialAnswers,
    missingAnswers,
    nestAnswers,
    type AskAnswers,
    type AskBlockAnswers,
    type AskBlocks,
} from "@/shared/askBlocks";
import { isRequired } from "@/shared/askDefaults";
import { uiText } from "@/shared/uiText";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";

export type { AskAnswers, AskBlockAnswers, AskBlocks } from "@/shared/askBlocks";

export function AskInputsForm({
    askInput,
    agentTitle,
    disabled = false,
    onSubmit,
}: {
    askInput: AskBlocks;
    agentTitle?: string | null;
    disabled?: boolean;
    onSubmit: (answers: AskBlockAnswers) => void;
}) {
    const blocks = useMemo(() => flattenAskBlocks(askInput), [askInput]);
    const [values, setValues] = useState<Record<string, AskAnswers>>(() => initialAnswers(blocks));

    const [checked, setChecked] = useState(false);

    useEffect(() => {
        setValues(initialAnswers(blocks));
        setChecked(false);
    }, [blocks]);

    const missing = useMemo(() => missingAnswers(blocks, values), [blocks, values]);

    const submit = () => {
        if (Object.keys(missing).length > 0) {
            setChecked(true);
            return;
        }
        onSubmit(nestAnswers(blocks, values));
    };

    const setValue = (key: string, name: string, value: string | string[]) =>
        setValues((prev) => ({ ...prev, [key]: { ...prev[key], [name]: value } }));

    const toggleMany = (key: string, name: string, option: string, checked: boolean) =>
        setValues((prev) => {
            const current = new Set((prev[key]?.[name] ?? []) as string[]);
            if (checked) current.add(option);
            else current.delete(option);
            return { ...prev, [key]: { ...prev[key], [name]: [...current] } };
        });

    const several = blocks.length > 1;

    return (
        <form
            noValidate
            onSubmit={(e) => {
                e.preventDefault();
                if (!disabled) submit();
            }}
            className="rounded-xl border border-primary/40 bg-primary/5 px-3 py-3 shadow-sm"
        >
            {agentTitle ? (
                <div className="text-xs text-muted-foreground">
                    Waiting on you: <span className="font-medium">{agentTitle}</span>
                </div>
            ) : null}

            <fieldset disabled={disabled} className="space-y-5">
                {blocks.map((b, index) => {
                    const key = blockKey(b.path);
                    const inputs = b.block.inputs ?? [];
                    return (
                        <section
                            key={key}
                            aria-label={several ? `Question ${index + 1}` : undefined}
                            className={several && index > 0 ? "border-t pt-4" : undefined}
                        >
                            {several ? (
                                <div className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">
                                    Question {index + 1} of {blocks.length}
                                </div>
                            ) : null}
                            <div className="text-sm font-medium">
                                {b.block.message || "Please provide these inputs"}
                            </div>

                            <div className="mt-4 space-y-4">
                                {inputs.map((input) => (
                                    <AskField
                                        key={input.name}
                                        id={`ask-${key}-${input.name}`}
                                        input={input}
                                        value={values[key]?.[input.name]}
                                        disabled={disabled}
                                        missing={
                                            checked && (missing[key] ?? []).includes(input.name)
                                        }
                                        onChange={(v) => setValue(key, input.name, v)}
                                        onToggle={(option, checked) =>
                                            toggleMany(key, input.name, option, checked)
                                        }
                                    />
                                ))}
                            </div>
                        </section>
                    );
                })}
            </fieldset>

            <div className="mt-4 flex justify-end">
                <Button type="submit" disabled={disabled}>
                    <CircleCheck className="h-4 w-4" />
                    Submit
                </Button>
            </div>
        </form>
    );
}

function AskField({
    id,
    input,
    value,
    disabled,
    missing,
    onChange,
    onToggle,
}: {
    id: string;
    input: AskInputModel;
    value: string | string[] | undefined;
    disabled: boolean;
    missing: boolean;
    onChange: (value: string) => void;
    onToggle: (option: string, checked: boolean) => void;
}) {
    const label = input.label || input.name;
    const description = input.description ?? "";
    const options = input.options ?? [];
    const descriptionId = description ? `${id}-description` : undefined;

    return (
        <div className="space-y-2">
            <div className="space-y-1">
                <Label className="text-sm" htmlFor={id}>
                    {label}
                    {isRequired(input) ? null : (
                        <span className="font-normal text-muted-foreground">(optional)</span>
                    )}
                </Label>
                {description ? (
                    <div id={descriptionId} className="text-xs text-muted-foreground">
                        {description}
                    </div>
                ) : null}
            </div>

            {input.type === "chooseOne" ? (
                <Select
                    value={(value as string) ?? ""}
                    onValueChange={onChange}
                    disabled={disabled}
                >
                    <SelectTrigger
                        id={id}
                        className="w-full"
                        aria-invalid={missing || undefined}
                        aria-describedby={descriptionId}
                    >
                        <SelectValue placeholder="Select…" />
                    </SelectTrigger>
                    <SelectContent>
                        {options.map((option) => (
                            <SelectItem key={option} value={option}>
                                {option}
                            </SelectItem>
                        ))}
                    </SelectContent>
                </Select>
            ) : input.type === "chooseMany" ? (
                <div className="space-y-2 rounded-xl border bg-background/40 p-3">
                    {options.map((option) => (
                        <label key={option} className="flex items-center gap-2 text-sm">
                            <Checkbox
                                checked={Array.isArray(value) ? value.includes(option) : false}
                                onCheckedChange={(checked) => onToggle(option, checked === true)}
                            />
                            <span className="break-words">{option}</span>
                        </label>
                    ))}
                </div>
            ) : input.type === "text" ? (
                <Textarea
                    id={id}
                    name={`agent-input-${input.name}`}
                    autoComplete="off"
                    aria-invalid={missing || undefined}
                    aria-describedby={descriptionId}
                    value={(value as string) ?? ""}
                    onChange={(e) => onChange(e.target.value)}
                />
            ) : (
                <Input
                    id={id}
                    type={input.type === "password" ? "password" : "text"}
                    name={`agent-input-${input.name}`}
                    autoComplete={input.type === "password" ? "new-password" : "off"}
                    aria-invalid={missing || undefined}
                    aria-describedby={descriptionId}
                    value={(value as string) ?? ""}
                    onChange={(e) => onChange(e.target.value)}
                />
            )}
            {missing ? (
                <p id={`${id}-missing`} role="alert" className="text-xs text-destructive">
                    {uiText("validate.askNeeded")}
                </p>
            ) : null}
        </div>
    );
}

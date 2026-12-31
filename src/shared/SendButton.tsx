import { ArrowUp, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export function SendButton({
    onClick,
    disabled,
    busy = false,
    label = "Send",
}: {
    onClick: () => void;
    disabled: boolean;
    busy?: boolean;
    label?: string;
}) {
    return (
        <button
            type="button"
            aria-label={label}
            title={label}
            onClick={onClick}
            disabled={disabled}
            className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-full transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40",
                disabled && !busy
                    ? "cursor-not-allowed bg-muted text-muted-foreground/60"
                    : "bg-primary text-primary-foreground hover:bg-primary/90",
            )}
        >
            {busy ? (
                <Loader2 className="size-4 animate-spin" aria-hidden />
            ) : (
                <ArrowUp className="size-4" strokeWidth={2.5} aria-hidden />
            )}
        </button>
    );
}

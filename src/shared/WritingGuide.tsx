import { useState } from "react";
import { CircleHelp } from "lucide-react";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { HoverTip } from "@/shared/HoverTip";
import { safeMarkdownHtml } from "@/shared/safeMarkdown";
import { useUiText } from "@/shared/uiText";

const GUIDE_CLASSES = [
    "break-words text-sm leading-6 text-foreground",
    "[&_p]:my-2 [&>p:first-child]:mt-0",
    "[&_h3]:mt-6 [&_h3]:mb-2 [&_h3]:border-t [&_h3]:pt-4 [&_h3]:text-base [&_h3]:font-semibold [&_h3]:leading-6",
    "[&_ul]:my-2 [&_ul]:list-disc [&_ul]:space-y-1.5 [&_ul]:pl-5 [&_li]:pl-1 [&_li::marker]:text-muted-foreground",
    "[&_blockquote]:my-3 [&_blockquote]:rounded-md [&_blockquote]:border-l-4 [&_blockquote]:border-primary/40 [&_blockquote]:bg-muted/60 [&_blockquote]:px-4 [&_blockquote]:py-2.5 [&_blockquote_p]:my-0",
    "[&_strong]:font-semibold",
].join(" ");

export function WritingGuideButton({ guide }: { guide: "title" | "description" }) {
    const t = useUiText();
    const [open, setOpen] = useState(false);
    const title = guide === "title" ? t("agent.titleGuideTitle") : t("agent.descriptionGuideTitle");
    const body = guide === "title" ? t("agent.titleGuide") : t("agent.descriptionGuide");
    return (
        <>
            <HoverTip tip={title}>
                <button
                    type="button"
                    aria-label={title}
                    onClick={() => setOpen(true)}
                    className="inline-flex size-6 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
                >
                    <CircleHelp className="h-4 w-4" aria-hidden />
                </button>
            </HoverTip>
            <Dialog open={open} onOpenChange={setOpen}>
                <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-2xl">
                    <DialogHeader>
                        <DialogTitle className="pr-8">{title}</DialogTitle>
                        <DialogDescription className="sr-only">{title}</DialogDescription>
                    </DialogHeader>
                    <div
                        className={GUIDE_CLASSES}
                        dangerouslySetInnerHTML={{ __html: safeMarkdownHtml(body) }}
                    />
                </DialogContent>
            </Dialog>
        </>
    );
}

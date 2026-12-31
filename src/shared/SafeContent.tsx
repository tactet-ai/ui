import React from "react";
import DOMPurify from "dompurify";
import { renderMarkdown } from "@/shared/safeMarkdown";
import type { ContentPartApi } from "@/orval/tactet.schemas";

type SafeContentProps = {
    part: ContentPartApi;
};

export const SafeContent: React.FC<SafeContentProps> = ({ part }) => {
    if (part.contentType === "image") {
        if (part.data && part.mimeType) {
            return (
                <div className="mt-2">
                    <img
                        src={`data:${part.mimeType};base64,${part.data}`}
                        alt="Image output"
                        className="max-h-[320px] max-w-full rounded-md border object-contain"
                    />
                </div>
            );
        }
        return null;
    }

    return <MarkdownText text={part.text} />;
};

export const MarkdownText: React.FC<{ text: string }> = ({ text }) => (
    <SanitizedHtml html={renderMarkdown(text)} />
);

const SanitizedHtml: React.FC<{ html: string }> = ({ html }) => (
    <div
        className="safe-prose prose prose-sm max-w-none break-words"
        dangerouslySetInnerHTML={{
            __html: DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }),
        }}
    />
);

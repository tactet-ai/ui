import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";

const md = new MarkdownIt({
    html: true,
    linkify: true,
    breaks: true,
    typographer: true,
});

export function renderMarkdown(text: string): string {
    return md.render(text);
}

export function safeMarkdownHtml(text: string): string {
    return DOMPurify.sanitize(renderMarkdown(text), { USE_PROFILES: { html: true } });
}

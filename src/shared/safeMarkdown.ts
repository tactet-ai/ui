import DOMPurify from "dompurify";
import MarkdownIt from "markdown-it";

const md = new MarkdownIt({
    html: true,
    linkify: true,
    breaks: true,
    typographer: true,
});

const FORM_TAGS = ["form", "input", "button", "select", "option", "textarea", "style"];
const OVERLAY_STYLE = /position\s*:\s*(fixed|absolute|sticky)|url\s*\(|expression\s*\(/i;

const purifier = DOMPurify(window);

purifier.addHook("uponSanitizeAttribute", (_node, data) => {
    if (data.attrName === "style" && OVERLAY_STYLE.test(data.attrValue)) data.keepAttr = false;
});

purifier.addHook("afterSanitizeAttributes", (node) => {
    if (node.nodeName !== "A") return;
    const href = node.getAttribute("href");
    if (!href || href.startsWith("#")) return;
    node.setAttribute("target", "_blank");
    node.setAttribute("rel", "noopener noreferrer");
});

export function renderMarkdown(text: string): string {
    return md.render(text);
}

export function sanitizeHtml(html: string): string {
    return purifier.sanitize(html, {
        USE_PROFILES: { html: true },
        FORBID_TAGS: FORM_TAGS,
        ADD_ATTR: ["target"],
    });
}

export function safeMarkdownHtml(text: string): string {
    return sanitizeHtml(renderMarkdown(text));
}

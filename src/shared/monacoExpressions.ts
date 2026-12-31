import { findNodeAtLocation, getLocation, parseTree, type Node } from "jsonc-parser";
import { COMMAND_LABEL_DELIMITER } from "@/shared/monacoSchemas";

export type ExpressionNamespace = "result" | "sys";

export type ExpressionItem = { name: string; documentation: string };

export type ExpressionContext = {
    namespace: ExpressionNamespace;
    prefix: string;
    items: ExpressionItem[];
};

export type ExpressionSources = {
    commandListKeys: readonly string[];
    resultCommands: readonly string[];
    resultErrorKey?: string | null;
    resultErrorBlock?: string | null;
    sysNames: readonly string[];
    sysHelp?: (name: string) => string;
};

const NAMESPACE_AT_CARET = /(?:^|[^A-Za-z0-9_.])(result|sys)\.([A-Za-z0-9_]*)$/;

function stringValueAt(
    text: string,
    offset: number,
): { raw: string; path: (string | number)[] } | null {
    const location = getLocation(text, offset);
    if (location.isAtPropertyKey) return null;
    const node = location.previousNode;
    if (!node || node.type !== "string") return null;
    if (offset <= node.offset || offset > node.offset + node.length) return null;
    return { raw: text.slice(node.offset + 1, offset), path: location.path };
}

function keyOf(property: Node): string | null {
    const key = property.children?.[0];
    return typeof key?.value === "string" ? key.value : null;
}

function resultKeysBefore(
    block: Node | undefined,
    offset: number,
    listKeys: ReadonlySet<string>,
    producers: readonly string[],
    out: string[],
): void {
    if (block?.type !== "object") return;
    for (const property of block.children ?? []) {
        const key = keyOf(property);
        const value = property.children?.[1];
        if (!key || !value) continue;
        const command = key.split(COMMAND_LABEL_DELIMITER)[0];
        const endsBefore = property.offset + property.length <= offset;
        if (endsBefore && producers.includes(command) && !out.includes(key)) out.push(key);
        if (value.type !== "object") continue;
        for (const field of value.children ?? []) {
            const fieldKey = keyOf(field);
            if (fieldKey && listKeys.has(fieldKey)) {
                resultKeysBefore(field.children?.[1], offset, listKeys, producers, out);
            }
        }
    }
}

export function expressionContextAt(
    text: string,
    offset: number,
    sources: ExpressionSources,
): ExpressionContext | null {
    const at = stringValueAt(text, offset);
    if (!at || !at.raw.trimStart().startsWith("{")) return null;
    const match = NAMESPACE_AT_CARET.exec(at.raw);
    if (!match) return null;
    const namespace = match[1] as ExpressionNamespace;
    const prefix = match[2];

    let names: ExpressionItem[];
    if (namespace === "sys") {
        names = sources.sysNames.map((name) => ({
            name,
            documentation: sources.sysHelp?.(name) ?? "",
        }));
    } else {
        const [root, functionName, functionPart] = at.path;
        const keys: string[] = [];
        const inFunction = root === "functions" && typeof functionName === "string";
        const errorBlock = sources.resultErrorBlock;
        const handlingError = inFunction && !!errorBlock && at.path.slice(2).includes(errorBlock);
        if (inFunction) {
            const tree = parseTree(text);
            const scope = errorBlock && functionPart === errorBlock ? errorBlock : "commands";
            const commands = tree
                ? findNodeAtLocation(tree, ["functions", functionName, scope])
                : undefined;
            resultKeysBefore(
                commands,
                offset,
                new Set(sources.commandListKeys),
                sources.resultCommands,
                keys,
            );
        }
        names = keys.map((name) => ({ name, documentation: `The result of ${name}.` }));
        const errorKey = sources.resultErrorKey;
        if (handlingError && errorKey && !keys.includes(errorKey)) {
            names.push({
                name: errorKey,
                documentation: `The message of the error being handled, as a string. Check it is set with sys.exists('result', '${errorKey}').`,
            });
        }
    }

    return { namespace, prefix, items: names.filter((item) => item.name.startsWith(prefix)) };
}

import { loader } from "@monaco-editor/react";

const vs = new URL("monaco/vs", document.baseURI);
loader.config({ paths: { vs: `${vs.origin}${vs.pathname}` } });

type Entry = { key: string; text: string; values?: { value: string; text: string }[] };

const ENTRIES: Entry[] = [
    {
        key: "apiTimeoutSeconds",
        text: "Timeout in seconds for REST API calls from the UI. Keep this above 60 seconds as some calls can take up to one minute.",
    },
    {
        key: "toastDurationSeconds",
        text: "Default number of seconds that pop-up messages remain visible.",
    },
    {
        key: "search.tag",
        text: "Only agents carrying this tag are searched. Leave empty to search every tag.",
    },
    {
        key: "search.confirmRun",
        text: "true asks the user to confirm the agent a search found before it runs. Leave it out or set false to run it straight away.",
    },
];

export function UiConfigHelp() {
    return (
        <dl className="space-y-2 py-1 text-left [text-wrap:pretty]">
            {ENTRIES.map((entry) => (
                <div key={entry.key}>
                    <dt className="font-mono font-semibold">{entry.key}</dt>
                    <dd>{entry.text}</dd>
                    {entry.values ? (
                        <dd>
                            <dl className="mt-1 space-y-1 pl-3">
                                {entry.values.map((v) => (
                                    <div key={v.value}>
                                        <dt className="font-mono">{v.value}</dt>
                                        <dd className="opacity-80">{v.text}</dd>
                                    </div>
                                ))}
                            </dl>
                        </dd>
                    ) : null}
                </div>
            ))}
        </dl>
    );
}

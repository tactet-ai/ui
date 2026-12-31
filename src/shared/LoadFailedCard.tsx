import { RefreshCcw } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { uiText } from "@/shared/uiText";

export function LoadFailedCard({
    title,
    message,
    onRetry,
    retrying = false,
}: {
    title: string;
    message: string;
    onRetry: () => void;
    retrying?: boolean;
}) {
    return (
        <Card className="w-full">
            <CardHeader>
                <ModuleCardTitle title={title} />
            </CardHeader>
            <CardContent className="space-y-4">
                <Alert variant="destructive">
                    <AlertTitle>{uiText("config.loadFailed")}</AlertTitle>
                    <AlertDescription>{message}</AlertDescription>
                </Alert>
                <Button type="button" variant="outline" onClick={onRetry} disabled={retrying}>
                    <RefreshCcw className={retrying ? "h-4 w-4 animate-spin" : "h-4 w-4"} />
                    {retrying ? "Trying again…" : "Try again"}
                </Button>
            </CardContent>
        </Card>
    );
}

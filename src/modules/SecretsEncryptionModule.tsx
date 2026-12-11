import { useState } from "react";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { ModuleCardTitle } from "@/shared/ModuleCardTitle";
import { SecretsSection } from "@/modules/SecretsConfigModule";
import { EncryptionSection } from "@/modules/EncryptionModule";
import { useUnsavedChanges } from "@/shared/useUnsavedChanges";
import { ConfigFields } from "@/shared/ConfigFields";
import { useCanChangeConfig } from "@/shared/configAccess";
import { uiText } from "@/shared/uiText";

export default function SecretsEncryptionModule() {
    const canChange = useCanChangeConfig();
    const [secretsDirty, setSecretsDirty] = useState(false);
    const [encryptionDirty, setEncryptionDirty] = useState(false);
    const { dialog: unsavedDialog } = useUnsavedChanges({
        isDirty: () => secretsDirty || encryptionDirty,
        what: "page",
    });

    return (
        <div className="w-full space-y-4">
            <Card className="border-muted">
                <CardHeader>
                    <ModuleCardTitle title="Secrets & encryption" help="secrets-encryption" />
                    {canChange ? null : (
                        <p className="text-sm text-muted-foreground">{uiText("config.readOnly")}</p>
                    )}
                </CardHeader>
                <ConfigFields readOnly={!canChange}>
                    <CardContent className="space-y-8">
                        <SecretsSection onDirtyChange={setSecretsDirty} />
                        <Separator />
                        <EncryptionSection onDirtyChange={setEncryptionDirty} />
                    </CardContent>
                </ConfigFields>
            </Card>
            {unsavedDialog}
        </div>
    );
}

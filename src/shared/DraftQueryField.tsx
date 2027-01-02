import { MAX_LENGTHS } from "@/shared/schemaRules";
import type { ReactNode, Ref } from "react";
import { HoverTip } from "@/shared/HoverTip";
import { Composer } from "@/shared/Composer";
import { uiText } from "@/shared/uiText";

export function DraftQueryField({
    inConversation,
    validationRequest,
    followupRequest,
    disabled = false,
    onValidationRequestChange,
    onFollowupRequestChange,
    onStartOver,
    action,
    inputRef,
}: {
    inConversation: boolean;
    validationRequest: string;
    followupRequest: string;
    disabled?: boolean;
    onValidationRequestChange: (value: string) => void;
    onFollowupRequestChange: (value: string) => void;
    onStartOver: () => void;
    action?: ReactNode;
    inputRef?: Ref<HTMLTextAreaElement>;
}) {
    const label = inConversation ? "Follow-up request" : "Validation request";
    return (
        <Composer
            ref={inputRef}
            id="validationRequest"
            aria-label={label}
            rows={2}
            maxLength={inConversation ? undefined : MAX_LENGTHS.VALIDATION_REQUEST.max}
            value={inConversation ? followupRequest : validationRequest}
            onChange={(e) =>
                inConversation
                    ? onFollowupRequestChange(e.target.value)
                    : onValidationRequestChange(e.target.value)
            }
            placeholder={
                inConversation
                    ? "Make another request in this conversation."
                    : "A typical user request."
            }
            options={
                <>
                    <HoverTip
                        tip={
                            inConversation
                                ? uiText("draft.followupHelp")
                                : uiText("draft.validationQueryHelp")
                        }
                    >
                        <span className="cursor-help px-1 text-xs text-muted-foreground">
                            {label}
                        </span>
                    </HoverTip>
                    {inConversation ? (
                        <button
                            type="button"
                            disabled={disabled}
                            onClick={onStartOver}
                            className="rounded px-1 text-xs text-primary underline-offset-2 hover:underline disabled:opacity-50"
                        >
                            Start over with the validation request
                        </button>
                    ) : null}
                </>
            }
            action={action}
        />
    );
}

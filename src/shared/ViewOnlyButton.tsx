import { forwardRef, type HTMLAttributes } from "react";

export const ViewOnlyButton = forwardRef<HTMLSpanElement, HTMLAttributes<HTMLSpanElement>>(
    function ViewOnlyButton({ onKeyDown, ...rest }, ref) {
        return (
            <span
                ref={ref}
                role="button"
                tabIndex={0}
                {...rest}
                onKeyDown={(e) => {
                    onKeyDown?.(e);
                    if (e.defaultPrevented) return;
                    if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.currentTarget.click();
                    }
                }}
            />
        );
    },
);

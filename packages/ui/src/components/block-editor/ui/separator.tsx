import * as React from "react";

import { cn } from "./utils";

export type SeparatorProps = React.HTMLAttributes<HTMLDivElement>;

const Separator = React.forwardRef<HTMLDivElement, SeparatorProps>(
  ({ className, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        "block-editor-bubble-separator mx-0.5 h-5 w-px bg-border shrink-0",
        className
      )}
      {...props}
    />
  )
);
Separator.displayName = "Separator";

export { Separator };

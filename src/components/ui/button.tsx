import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-ink text-paper hover:bg-ink/90",
        accent: "bg-accent text-accent-ink hover:bg-accent/90",
        outline: "border border-rule bg-transparent text-ink hover:border-rule-strong hover:bg-surface-2",
        ghost: "text-muted hover:bg-surface-2 hover:text-ink",
        link: "text-accent underline-offset-2 hover:underline",
      },
      size: {
        sm: "h-6 px-2 text-[10.5px]",
        default: "h-7 px-2.5 text-[11px]",
        lg: "h-8 px-3 text-[11.5px]",
        icon: "size-6",
      },
    },
    defaultVariants: { variant: "ghost", size: "default" },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp ref={ref} className={cn(buttonVariants({ variant, size, className }))} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };

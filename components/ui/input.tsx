import * as React from "react";
import { cn } from "@/lib/utils";

const Input = React.forwardRef<
  HTMLInputElement,
  React.InputHTMLAttributes<HTMLInputElement>
>(({ className, type, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        "flex h-10 w-full rounded-xl border border-[#dfe7dc] bg-[#fbfcf9] px-3 py-1 text-sm shadow-sm shadow-[#173a30]/[.02] transition-all placeholder:text-[#9aa69a] focus-visible:border-[#94af8e] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#94af8e]/25 disabled:cursor-not-allowed disabled:opacity-50 dark:border-zinc-700 dark:bg-zinc-900 dark:placeholder:text-zinc-500",
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = "Input";

export { Input };

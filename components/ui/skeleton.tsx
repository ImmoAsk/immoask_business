import type { HTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("animate-pulse rounded-md motion-reduce:animate-none bg-zinc-200 dark:bg-white/10", className)}
      {...props}
    />
  );
}

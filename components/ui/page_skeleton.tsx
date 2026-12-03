import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/cn";

const panel = "rounded-3xl border border-zinc-100 bg-white dark:border-white/10 dark:bg-zinc-950";

const times = (count: number) => Array.from({ length: count }, (_, index) => index);

/** Placeholder for a row of KPI cards. */
export function KpiGridSkeleton({ count = 4, wideFirst = false }: { count?: number; wideFirst?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid gap-5 sm:grid-cols-2",
        wideFirst ? "xl:grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,1fr))]" : "xl:grid-cols-4",
      )}
    >
      {times(count).map((index) => (
        <div key={index} className={cn(panel, "flex flex-col gap-5 p-6", wideFirst && index === 0 && "sm:col-span-2 xl:col-span-1")}>
          <div className="flex items-center gap-3">
            <Skeleton className="size-11 shrink-0 rounded-2xl!" />
            <Skeleton className="h-4 w-28" />
          </div>
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-40 max-w-full" />
        </div>
      ))}
    </div>
  );
}

/** Placeholder for a panel holding a list or table of rows. */
export function RowsPanelSkeleton({ rows = 8, className }: { rows?: number; className?: string }) {
  return (
    <div aria-hidden="true" className={cn(panel, "min-w-0 overflow-hidden", className)}>
      <div className="flex items-center justify-between gap-3 border-b border-zinc-100 px-6 py-5 dark:border-white/10">
        <Skeleton className="h-6 w-44" />
        <Skeleton className="h-6 w-20" />
      </div>
      <div className="divide-y divide-zinc-100 dark:divide-white/10">
        {times(rows).map((index) => (
          <div key={index} className="flex items-center gap-4 px-6 py-4">
            <Skeleton className="size-10 shrink-0 rounded-full!" />
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-48 max-w-full" />
              <Skeleton className="h-3 w-32 max-w-full" />
            </div>
            <Skeleton className="hidden h-4 w-28 md:block" />
            <Skeleton className="hidden h-4 w-24 lg:block" />
            <Skeleton className="h-6 w-20 shrink-0 rounded-full!" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Placeholder for a block such as a chart or a detail panel. */
export function PanelSkeleton({ className }: { className?: string }) {
  return (
    <div aria-hidden="true" className={cn(panel, "flex flex-col gap-5 p-6", className)}>
      <Skeleton className="h-6 w-40 max-w-full" />
      <Skeleton className="h-40 w-full rounded-2xl!" />
      <Skeleton className="h-4 w-full" />
      <Skeleton className="h-4 w-2/3" />
    </div>
  );
}

export type ListPageSkeletonProps = {
  title: string;
  description: string;
  /** Announced to screen readers, e.g. "Chargement des locataires…". */
  label: string;
  /** The first KPI card is the wide, headline one. */
  wideFirstKpi?: boolean;
  /** The page shows a detail panel beside its table. */
  detail?: boolean;
};

/** Loading state of a back-office list page: real heading, then placeholders for KPIs, search, table and detail panel. */
export function ListPageSkeleton({ title, description, label, wideFirstKpi, detail = false }: ListPageSkeletonProps) {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-8">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-zinc-950 sm:text-3xl dark:text-zinc-50">{title}</h1>
        <p className="mt-1 max-w-2xl text-sm text-zinc-500 dark:text-zinc-400">{description}</p>
        <p role="status" className="sr-only">
          {label}
        </p>
      </header>
      <KpiGridSkeleton wideFirst={wideFirstKpi} />
      <div aria-hidden="true" className="flex flex-col gap-4">
        <div className="flex gap-3">
          <Skeleton className="h-12 flex-1 rounded-2xl!" />
          <Skeleton className="h-12 w-28 rounded-2xl! sm:w-40" />
        </div>
        <div className="flex gap-2 overflow-hidden">
          {times(4).map((index) => (
            <Skeleton key={index} className="h-9 w-28 shrink-0 rounded-full!" />
          ))}
        </div>
      </div>
      {detail ? (
        <div className="grid items-start gap-6 min-[100rem]:grid-cols-[minmax(0,1fr)_420px]">
          <RowsPanelSkeleton />
          <PanelSkeleton />
        </div>
      ) : (
        <RowsPanelSkeleton />
      )}
    </div>
  );
}

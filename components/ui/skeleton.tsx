import { cn } from "@/lib/utils";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn("skeleton-shimmer rounded-lg", className)}
      aria-hidden="true"
    />
  );
}

export function PageLoadingSkeleton({ cards = 4 }: { cards?: number }) {
  return (
    <div className="animate-page-enter mx-auto max-w-7xl px-4 py-8 sm:px-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-7 w-56" />
          <Skeleton className="h-4 w-80 max-w-[70vw]" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div
        className={cn(
          "grid gap-4 sm:grid-cols-2",
          cards === 4 ? "lg:grid-cols-4" : cards === 3 ? "lg:grid-cols-3" : "lg:grid-cols-2"
        )}
      >
        {Array.from({ length: cards }).map((_, i) => (
          <Skeleton key={i} className="h-24 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </div>
  );
}

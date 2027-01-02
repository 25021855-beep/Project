import { Skeleton } from "@/components/ui/skeleton";

export default function AttemptLoading() {
  return (
    <div className="min-h-screen bg-background">
      <div className="h-14 border-b bg-card px-4 flex items-center justify-between">
        <Skeleton className="h-5 w-48" />
        <div className="flex gap-2">
          <Skeleton className="h-8 w-20" />
          <Skeleton className="h-8 w-20" />
        </div>
      </div>
      <div className="mx-auto max-w-7xl p-4 sm:p-5 flex gap-5">
        <div className="flex-1 space-y-4">
          <Skeleton className="h-6 w-52" />
          <Skeleton className="h-56 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
        <Skeleton className="hidden lg:block w-64 h-96 rounded-xl" />
      </div>
    </div>
  );
}

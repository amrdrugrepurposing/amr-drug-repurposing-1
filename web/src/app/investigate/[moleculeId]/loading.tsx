import { PageSkeleton, SkeletonBar, SkeletonCard } from "@/components/primitives/Skeleton";

/**
 * The medicine dossier takes several queries, each of which can degrade on its
 * own. This holds the shape of the header and the first sections so the page
 * does not jump as they land.
 */
export default function Loading() {
  return (
    <PageSkeleton label="Loading this medicine's dossier, please wait.">
      <div className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <SkeletonCard key={i} lines={4} />
        ))}
      </div>
      <div className="mt-14 grid gap-4">
        <SkeletonBar className="h-6 w-[min(100%,24ch)]" />
        <SkeletonBar className="h-3 w-[min(100%,52ch)]" />
        <div className="mt-2 grid gap-3 lg:grid-cols-2">
          <SkeletonCard lines={5} />
          <SkeletonCard lines={5} />
        </div>
      </div>
    </PageSkeleton>
  );
}

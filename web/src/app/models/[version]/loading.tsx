import { PageSkeleton, SkeletonCard } from "@/components/primitives/Skeleton";

/** Shown while the model record is read from the registry. */
export default function Loading() {
  return (
    <PageSkeleton label="Loading this model card, please wait.">
      <div className="mt-10">
        <SkeletonCard lines={8} />
      </div>
    </PageSkeleton>
  );
}

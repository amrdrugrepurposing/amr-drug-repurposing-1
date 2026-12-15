import { PageSkeleton } from "@/components/primitives/Skeleton";

/** Shown while this page's data is fetched. Shape only, never a figure. */
export default function Loading() {
  return <PageSkeleton label="Loading the methodology page, please wait." cards={3} />;
}

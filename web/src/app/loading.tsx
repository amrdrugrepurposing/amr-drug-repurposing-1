import { PageSkeleton } from "@/components/primitives/Skeleton";

/**
 * The fallback for any route that does not define its own loading state, so
 * no page is ever left on a blank screen while its data is read.
 */
export default function Loading() {
  return <PageSkeleton label="Loading this page, please wait." cards={3} />;
}

import CarCollectionSection from "./CarCollectionSection";
import type { ProductCard } from "../../../types/api";

export default function FeaturedCars({ cars, loading }: { cars: readonly ProductCard[]; loading?: boolean }) {
  return (
    <CarCollectionSection
      id="featured-cars"
      title="Featured cars"
      description="Explore our handpicked cars for your next journey."
      cars={cars}
      loading={loading}
      skeletonCount={8}
      badgeLabel="Featured"
      previewLabel="Featured car"
    />
  );
}

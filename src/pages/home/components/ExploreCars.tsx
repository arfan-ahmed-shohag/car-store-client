import CarCollectionSection from "./CarCollectionSection";
import type { ProductCard } from "../../../types/api";

export default function ExploreCars({ cars, loading }: { cars: readonly ProductCard[]; loading?: boolean }) {
  return (
    <CarCollectionSection
      id="explore-cars"
      title="Explore more cars"
      description="More cars for your everyday drives and weekend plans."
      cars={cars}
      loading={loading}
      badgeLabel="Top pick"
      previewLabel="Car details"
    />
  );
}

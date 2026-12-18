import CarCollectionSection from "./CarCollectionSection";
import type { ProductCard } from "../../../types/api";

const NewArrivals = ({ cars, loading }: { cars: readonly ProductCard[]; loading?: boolean }) => {
  return (
    <CarCollectionSection
      id="new-arrivals"
      title="New arrivals"
      description="Find your next drive in our latest collection."
      cars={cars}
      loading={loading}
      skeletonCount={8}
      badgeLabel="New"
      previewLabel="New arrival"
    />
  );
};

export default NewArrivals;

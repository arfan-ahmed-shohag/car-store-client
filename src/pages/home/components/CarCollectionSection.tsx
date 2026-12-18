import NewArrivalCard from "./NewArrivalCard";
import { ArrivalCardSkeleton } from "../../../components/skeleton/CarCardSkeletons";
import type { ProductCard } from "../../../types/api";
import "./CarCollection.css";

interface CarCollectionSectionProps {
  id: string;
  title: string;
  description: string;
  cars: readonly ProductCard[];
  badgeLabel: string;
  previewLabel: string;
  loading?: boolean;
  /** How many placeholder cards to show while loading: the most the section can hold. */
  skeletonCount?: number;
}

export default function CarCollectionSection({ id, title, description, cars, badgeLabel, previewLabel, loading = false, skeletonCount = 4 }: CarCollectionSectionProps) {
  if (!loading && cars.length === 0) return null;
  return (
    <section id={id} className="home-section car-collection" aria-labelledby={`${id}-title`} aria-busy={loading}>
      <div className="home-container">
        <div className="home-section__heading car-collection__heading">
          <h2 id={`${id}-title`}>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="car-collection__grid">
          {loading
            ? Array.from({ length: skeletonCount }, (_, index) => <ArrivalCardSkeleton key={index} />)
            : cars.map((car) => <NewArrivalCard key={car.id} car={car} badgeLabel={badgeLabel} previewLabel={previewLabel} />)}
        </div>
      </div>
    </section>
  );
}

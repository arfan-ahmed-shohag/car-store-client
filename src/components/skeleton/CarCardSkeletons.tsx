import { Sk } from "./Sk";

/** Same box as NewArrivalCard: square image, name and price lines. */
export function ArrivalCardSkeleton() {
  return (
    <div className="arrival-card" aria-hidden="true">
      <div className="arrival-card__media"><Sk className="sk-fill" /></div>
      <div className="arrival-card__information">
        <Sk w="68%" className="sk-card-text" style={{ height: 16, marginBlock: 4 }} />
        <Sk w="38%" className="sk-card-text" style={{ height: 16, marginBlock: 4 }} />
      </div>
    </div>
  );
}

/** Same box as CatalogCarCard: the card plus the four specification rows. */
export function CatalogCardSkeleton() {
  return (
    <div className="catalog-card" aria-hidden="true">
      <ArrivalCardSkeleton />
      <ul className="catalog-card__specs">
        {[54, 70, 60, 74].map((width, index) => (
          <li key={index}><Sk w={14} h={14} className="sk-circle" /><Sk w={`${width}%`} h={12} /></li>
        ))}
      </ul>
    </div>
  );
}

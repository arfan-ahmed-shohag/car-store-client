import { Sk } from "../../components/skeleton/Sk";
import { ArrivalCardSkeleton } from "../../components/skeleton/CarCardSkeletons";

/** The car details page while the car loads: title, gallery, key specs and the price card. */
export function CarDetailsSkeleton() {
  return (
    <main className="car-details" aria-busy="true">
      <p className="sr-only" role="status">Loading car details…</p>
      <div className="car-details__container" aria-hidden="true">
        <div className="car-details__breadcrumb"><Sk w={260} h={14} /></div>
        <header className="cd-head">
          <div style={{ display: "grid", gap: 12, flex: 1 }}><Sk w={180} h={12} /><Sk w="55%" h={38} /><Sk w="40%" h={16} /></div>
          <div className="cd-head__actions">{Array.from({ length: 3 }, (_, index) => <Sk key={index} w={96} h={40} />)}</div>
        </header>
        <div className="cd-layout">
          <div className="cd-content">
            <div className="cd-gallery">
              <div className="cd-gallery__stage"><Sk className="sk-fill" /></div>
              <div className="cd-gallery__thumbs">{Array.from({ length: 5 }, (_, index) => <Sk key={index} w={104} h={78} />)}</div>
            </div>
            <div className="cd-keyspecs">
              {Array.from({ length: 8 }, (_, index) => <div key={index}><Sk w={22} h={22} className="sk-circle" /><Sk w="50%" h={12} /><Sk w="70%" h={15} /></div>)}
            </div>
            <div className="cd-section" style={{ display: "grid", gap: 10 }}><Sk w={160} h={26} /><Sk w="96%" /><Sk w="90%" /><Sk w="70%" /></div>
          </div>
          <aside className="cd-buy">
            <div className="cd-buy__card" style={{ display: "grid", gap: 14 }}>
              <div className="cd-buy__top"><Sk w={80} h={26} /><Sk w={100} h={30} /></div>
              <Sk w="60%" h={40} /><Sk w="45%" h={16} /><Sk w="70%" h={16} />
              <div style={{ display: "flex", gap: 10 }}>{Array.from({ length: 4 }, (_, index) => <Sk key={index} w={34} h={34} className="sk-circle" />)}</div>
              <Sk h={48} /><Sk h={48} />
              {Array.from({ length: 3 }, (_, index) => <Sk key={index} w="85%" h={14} />)}
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

/** "Similar cars": the same cards the catalogue shows. */
export function SimilarCarsSkeleton() {
  return (
    <div className="cd-similar__grid" aria-hidden="true">
      {Array.from({ length: 4 }, (_, index) => <ArrivalCardSkeleton key={index} />)}
    </div>
  );
}

/** Review cards: stars, text and author line. */
export function ReviewsSkeleton() {
  return (
    <div className="car-reviews__list" aria-hidden="true">
      {Array.from({ length: 2 }, (_, index) => (
        <div key={index} className="car-review">
          <Sk w={110} h={20} />
          <Sk w="96%" style={{ marginTop: 14 }} /><Sk w="72%" />
          <div className="car-review__author"><Sk w={120} h={12} /><Sk w={80} h={12} /></div>
        </div>
      ))}
    </div>
  );
}

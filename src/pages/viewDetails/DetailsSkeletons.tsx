import { Sk } from "../../components/skeleton/Sk";

/** The car details page while the product loads: gallery, summary card and specifications. */
export function CarDetailsSkeleton() {
  return (
    <main className="car-details" aria-busy="true">
      <p className="sr-only" role="status">Loading car details…</p>
      <div className="car-details__container" aria-hidden="true">
        <div className="car-details__breadcrumb"><Sk w={220} h={14} /></div>
        <section className="car-details__overview">
          <div className="car-gallery">
            <div className="car-gallery__stage"><Sk className="sk-fill" /></div>
            <div className="car-gallery__thumbnails">
              {Array.from({ length: 4 }, (_, index) => <Sk key={index} w={96} h={76} />)}
            </div>
          </div>
          <div className="car-summary">
            <div className="car-summary__top"><Sk w={90} h={14} /><Sk w={86} h={26} /></div>
            <Sk w="78%" h={34} style={{ marginBottom: 14 }} />
            <Sk w={150} h={18} style={{ marginBottom: 20 }} />
            <Sk w={190} h={30} style={{ marginBottom: 20 }} />
            <Sk w="96%" /><Sk w="90%" /><Sk w="64%" />
            <div style={{ display: "flex", gap: 10, marginTop: 24 }}>
              {Array.from({ length: 4 }, (_, index) => <Sk key={index} w={34} h={34} className="sk-circle" />)}
            </div>
            <div className="car-summary__highlights">
              {Array.from({ length: 6 }, (_, index) => (
                <div key={index}><Sk w={20} h={20} className="sk-circle" /><div style={{ flex: 1, display: "grid", gap: 7 }}><Sk w="50%" h={12} /><Sk w="70%" h={14} /></div></div>
              ))}
            </div>
            <div className="car-summary__purchase"><Sk h={48} /><Sk h={48} /></div>
            <Sk h={48} style={{ marginTop: 12 }} />
          </div>
        </section>
        <div className="car-details__lower">
          <div className="car-details__information">
            <div className="car-details__heading" style={{ display: "grid", gap: 12 }}><Sk w={140} h={12} /><Sk w={220} h={30} /></div>
            <dl className="car-specifications__table">
              {Array.from({ length: 8 }, (_, index) => <div key={index}><Sk w="60%" h={14} /><Sk w={`${55 + ((index * 17) % 35)}%`} h={14} /></div>)}
            </dl>
          </div>
          <aside className="car-similar">
            <div className="car-details__heading" style={{ display: "grid", gap: 12 }}><Sk w={120} h={12} /><Sk w={200} h={30} /></div>
            <SimilarCarsSkeleton />
          </aside>
        </div>
      </div>
    </main>
  );
}

/** "You may also like" cards: thumbnail, name and price. */
export function SimilarCarsSkeleton() {
  return (
    <div className="car-similar__list" aria-hidden="true">
      {Array.from({ length: 3 }, (_, index) => (
        <div key={index} className="car-similar__card">
          <div className="car-similar__image" style={{ position: "relative" }}><Sk className="sk-fill" /></div>
          <div><Sk w="85%" h={15} /><Sk w="45%" h={14} style={{ marginTop: 10 }} /></div>
          <span />
        </div>
      ))}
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

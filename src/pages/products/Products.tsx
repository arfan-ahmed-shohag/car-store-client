import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronDown, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import CatalogCarCard from "./components/CatalogCarCard";
import { CatalogCardSkeleton } from "../../components/skeleton/CarCardSkeletons";
import CatalogFilterFields from "./components/CatalogFilters";
import {
  CATALOG_PAGE_SIZE, catalogFilterLabels, catalogRanges, catalogSortOptions, createCatalogFilters,
  readCatalogParams, toProductQuery, writeCatalogParams, type CatalogFilters,
} from "./data/catalog";
import { useGetCatalogOptionsQuery, useGetProductsQuery, type ProductSort } from "../../redux/fetchers/products/productApi";
import { useAppSelector } from "../../redux/hooks";
import { selectCurrency } from "../../redux/fetchers/currency/currencySlice";
import { setPageMeta } from "../../lib/pageMeta";
import "../home/components/CarCollection.css";
import "./Products.css";
import "../shared/PageHero.css";

const Products = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currency = useAppSelector(selectCurrency);
  const state = useMemo(() => readCatalogParams(searchParams), [searchParams]);
  const { filters, sort: sortBy, page } = state;
  const [drawerFilters, setDrawerFilters] = useState<CatalogFilters>(createCatalogFilters);
  const [searchText, setSearchText] = useState(state.search);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const { data: options } = useGetCatalogOptionsQuery();
  const { data, isFetching, isError, refetch } = useGetProductsQuery(toProductQuery(state, currency));
  const cars = data?.items ?? [];
  const meta = data?.meta;

  useEffect(() => { setSearchText(state.search); }, [state.search]);

  const navigate = (next: Partial<typeof state>) => {
    // Any change other than paging starts again from page 1.
    setSearchParams(writeCatalogParams({ ...state, page: 1, ...next }), { preventScrollReset: true });
  };
  const setFilters = (next: CatalogFilters) => navigate({ filters: next });
  const setSortBy = (sort: ProductSort) => navigate({ sort });
  const goToPage = (nextPage: number) => {
    setSearchParams(writeCatalogParams({ ...state, page: nextPage }), { preventScrollReset: true });
    document.getElementById("catalog-results-title")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const submitSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    navigate({ search: searchText.trim().slice(0, 100) });
  };

  useEffect(() => {
    return setPageMeta({
      title: "Cars | AutoSphere",
      description: "Browse new and used cars at AutoSphere. Filter by brand, body type, fuel and price, compare models side by side, and buy online.",
    });
  }, []);

  const selectedFilters = (Object.keys(filters) as (keyof CatalogFilters)[]).flatMap((field) => {
    const value = filters[field];
    return (Array.isArray(value) ? value : value ? [value] : []).map((item) => ({ field, value: item }));
  });
  const resetFilters = () => navigate({ filters: createCatalogFilters(), search: "" });
  const changeFiltersOpen = (open: boolean) => {
    if (open) setDrawerFilters(filters);
    setFiltersOpen(open);
  };
  const applyDrawerFilters = () => {
    setFilters(drawerFilters);
    setFiltersOpen(false);
  };
  const removeFilter = (field: keyof CatalogFilters, value: string) => {
    const current = filters[field];
    setFilters({ ...filters, [field]: Array.isArray(current) ? current.filter((item) => item !== value) : "" });
  };
  const optionGroups: Partial<Record<keyof CatalogFilters, keyof NonNullable<typeof options>>> = {
    brand: "brands", bodyType: "bodyTypes", fuelType: "fuelTypes", category: "categories",
    warranty: "warranties", color: "colors", condition: "conditions",
  };
  const chipLabel = (field: keyof CatalogFilters, value: string) => {
    if (field === "minPrice" || field === "maxPrice") return `${catalogFilterLabels[field]}: ${catalogRanges[currency].prefix}${Number(value).toLocaleString("en-US")}`;
    if (field === "availability") return value === "in-stock" ? "In stock" : "Out of stock";
    const group = optionGroups[field];
    const list = group && group !== "models" ? options?.[group] : undefined;
    const name = list?.find((option) => option.slug === value)?.name ?? value;
    return `${catalogFilterLabels[field]}: ${name}`;
  };
  const firstShown = meta && meta.total > 0 ? (meta.page - 1) * meta.limit + 1 : 0;
  const lastShown = meta ? Math.min(meta.total, meta.page * meta.limit) : 0;
  const totalPages = meta?.totalPage ?? 1;
  const pageNumbers = Array.from({ length: totalPages }, (_, index) => index + 1)
    .filter((number) => number === 1 || number === totalPages || Math.abs(number - page) <= 1);

  return (
    <main className="catalog-page">
      <section className="page-hero catalog-hero" aria-labelledby="catalog-title">
        <img className="page-hero__image catalog-hero__image" src="/images/hero/service-and-repair.jpg" alt="" />
        <div className="page-hero__shade" aria-hidden="true" />
        <div className="page-hero__content">
          <p className="page-hero__eyebrow">Explore the collection</p>
          <h1 className="page-hero__title" id="catalog-title">Find your <span>next drive.</span></h1>
          <p className="page-hero__description">From everyday journeys to weekend escapes, discover a car that feels like you.</p>
        </div>
      </section>

      <div className="catalog-content">
        <div className="catalog-page__container catalog-layout">
          <aside className="catalog-sidebar" aria-labelledby="catalog-filters-title">
            <div className="catalog-sidebar__heading"><h2 id="catalog-filters-title"><SlidersHorizontal aria-hidden="true" />Filters</h2><button type="button" className="catalog-text-button" onClick={resetFilters}>Reset</button></div>
            <div className="catalog-sidebar__body"><CatalogFilterFields id="catalog-filters-desktop" filters={filters} options={options} currency={currency} onChange={setFilters} /></div>
          </aside>

          <section className="catalog-results" aria-labelledby="catalog-results-title">
            <form className="catalog-search" role="search" onSubmit={submitSearch}>
              <div className="catalog-search__field">
                <label htmlFor="catalog-search" className="sr-only">Search cars by name, brand or model</label>
                <Search aria-hidden="true" />
                <input id="catalog-search" type="search" name="search" maxLength={100} placeholder="Search by car name, brand or model" value={searchText} onChange={(event) => setSearchText(event.target.value)} />
                {searchText && <button type="button" className="catalog-search__clear" aria-label="Clear search" onClick={() => { setSearchText(""); if (state.search) navigate({ search: "" }); }}><X aria-hidden="true" /></button>}
              </div>
              <button type="submit" className="catalog-button">Search</button>
            </form>

            <div className="catalog-toolbar">
              <div className="catalog-toolbar__heading"><h2 id="catalog-results-title">{state.search ? `Results for “${state.search}”` : "All cars"}</h2><p>{meta ? `${meta.total} ${meta.total === 1 ? "car" : "cars"} to explore` : "Loading cars…"}</p></div>
              <div className="catalog-toolbar__controls">
                <Dialog.Root open={filtersOpen} onOpenChange={changeFiltersOpen}>
                  <Dialog.Trigger asChild><button type="button" className="catalog-mobile-filters"><SlidersHorizontal aria-hidden="true" />Filters{selectedFilters.length > 0 && <span>{selectedFilters.length}</span>}</button></Dialog.Trigger>
                  <Dialog.Portal>
                    <Dialog.Overlay className="catalog-drawer__overlay" />
                    <Dialog.Content className="catalog-drawer">
                      <div className="catalog-drawer__heading"><Dialog.Title>Filters</Dialog.Title><Dialog.Close className="catalog-drawer__close" aria-label="Close filters"><X aria-hidden="true" /></Dialog.Close></div>
                      <Dialog.Description className="sr-only">Choose the car details and price range you’re interested in.</Dialog.Description>
                      <div className="catalog-drawer__body"><CatalogFilterFields id="catalog-filters-mobile" filters={drawerFilters} options={options} currency={currency} onChange={setDrawerFilters} onApply={applyDrawerFilters} /></div>
                      <div className="catalog-drawer__footer"><button type="button" className="catalog-drawer__reset" onClick={() => setDrawerFilters(createCatalogFilters())}>Reset all</button><button type="submit" form="catalog-filters-mobile" className="catalog-button">Apply filters</button></div>
                    </Dialog.Content>
                  </Dialog.Portal>
                </Dialog.Root>
                <label className="catalog-toolbar__select" htmlFor="catalog-sort">Sort by<span className="catalog-select"><select id="catalog-sort" name="sort" value={sortBy} onChange={(event) => setSortBy(event.target.value as ProductSort)}>{catalogSortOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select><ChevronDown aria-hidden="true" /></span></label>
              </div>
            </div>

            {selectedFilters.length > 0 && (
              <div className="catalog-selected" role="group" aria-label="Selected filters">
                <div className="catalog-selected__chips">{selectedFilters.map(({ field, value }) => <button type="button" key={`${field}-${value}`} aria-label={`Remove ${chipLabel(field, value)}`} onClick={() => removeFilter(field, value)}>{chipLabel(field, value)}<X aria-hidden="true" /></button>)}</div>
                <button type="button" className="catalog-text-button" onClick={resetFilters}>Clear all</button>
              </div>
            )}

            {isError ? (
              <div className="catalog-empty" role="alert"><h3>We couldn't load cars</h3><p>Please check your connection and try again.</p><button type="button" className="catalog-button" onClick={() => refetch()}>Try again</button></div>
            ) : !isFetching && cars.length === 0 ? (
              <div className="catalog-empty"><h3>No cars match your search</h3><p>Try removing a filter or searching for something else.</p>{(selectedFilters.length > 0 || state.search) && <button type="button" className="catalog-button" onClick={resetFilters}>Clear filters</button>}</div>
            ) : (
              <div className="catalog-grid" aria-busy={isFetching}>
                {isFetching && cars.length === 0
                  ? Array.from({ length: CATALOG_PAGE_SIZE / 2 }, (_, index) => <CatalogCardSkeleton key={index} />)
                  : cars.map((car) => <CatalogCarCard key={car.id} car={car} />)}
              </div>
            )}

            {meta && meta.total > 0 && (
              <div className="catalog-results__footer">
                <p>Showing <strong>{firstShown}–{lastShown}</strong> of <strong>{meta.total}</strong> cars</p>
                <nav className="catalog-pagination" aria-label="Catalog pagination">
                  <button type="button" disabled={page <= 1} aria-label="Previous page" onClick={() => goToPage(page - 1)}><ChevronLeft aria-hidden="true" /></button>
                  {pageNumbers.map((number, index) => (
                    <span key={number} className="contents">
                      {index > 0 && number - pageNumbers[index - 1] > 1 && <span className="catalog-pagination__gap" aria-hidden="true">…</span>}
                      <button type="button" aria-current={number === page ? "page" : undefined} aria-label={`Page ${number}`} onClick={() => goToPage(number)}>{number}</button>
                    </span>
                  ))}
                  <button type="button" disabled={page >= totalPages} aria-label="Next page" onClick={() => goToPage(page + 1)}><ChevronRight aria-hidden="true" /></button>
                </nav>
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
};

export default Products;

import { catalogRanges, type CatalogFilters, type MultiFilter } from "../data/catalog";
import CatalogFilterGroup from "./CatalogFilterGroup";
import CatalogRangeFilter from "./CatalogRangeFilter";
import { Sk } from "../../../components/skeleton/Sk";
import type { CatalogOptions, Currency } from "../../../types/api";

interface Props {
  id: string;
  filters: CatalogFilters;
  options: CatalogOptions | undefined;
  currency: Currency;
  onChange: (filters: CatalogFilters) => void;
  onApply?: () => void;
}

interface Choice {
  value: string;
  label: string;
  color?: string | null;
}

export default function CatalogFilterFields({ id, filters, options, currency, onChange, onApply }: Props) {
  const range = catalogRanges[currency];

  function update<Key extends keyof CatalogFilters>(field: Key, value: CatalogFilters[Key]) {
    onChange({ ...filters, [field]: value });
  }

  const toggle = (field: MultiFilter, value: string) => {
    const selected = filters[field];
    update(field, selected.includes(value) ? selected.filter((item) => item !== value) : [...selected, value]);
  };

  const fromOptions = (list: CatalogOptions[keyof Omit<CatalogOptions, "models">] | undefined): Choice[] =>
    (list ?? []).map((option) => ({ value: option.slug, label: option.name, color: option.color }));

  const checkboxes = (field: MultiFilter, choices: Choice[]) => (
    !options ? (
      <div className="catalog-filter__options" aria-hidden="true">
        {[62, 48, 70, 55].map((width) => <div className="catalog-filter__option" key={width}><Sk w={16} h={16} /><Sk w={`${width}%`} h={12} /></div>)}
      </div>
    ) : choices.length === 0 ? <p className="catalog-filter__empty">No options yet</p> : (
      <div className="catalog-filter__options">
        {choices.map((choice) => (
          <label className="catalog-filter__option" key={choice.value}>
            <input type="checkbox" name={field} value={choice.value} checked={filters[field].includes(choice.value)} onChange={() => toggle(field, choice.value)} />
            {choice.color && <span className="catalog-filter__swatch" style={{ backgroundColor: choice.color }} aria-hidden="true" />}
            <span>{choice.label}</span>
          </label>
        ))}
      </div>
    )
  );

  const radios = (field: "condition" | "availability", choices: Choice[]) => (
    <div className="catalog-filter__options">
      {choices.map((choice) => (
        <label className="catalog-filter__option" key={choice.label}>
          <input type="radio" name={`${id}-${field}`} value={choice.value} checked={filters[field] === choice.value} onChange={() => update(field, choice.value as CatalogFilters[typeof field])} />
          <span>{choice.label}</span>
        </label>
      ))}
    </div>
  );

  return (
    <form id={id} className="catalog-filter-form" noValidate onSubmit={(event) => { event.preventDefault(); onApply?.(); }}>
      <CatalogFilterGroup title={`Price range (${currency})`} defaultOpen>
        <CatalogRangeFilter
          key={currency}
          id={`${id}-price`}
          label="price"
          min={range.min}
          max={range.max}
          step={range.step}
          names={["minPrice", "maxPrice"]}
          values={[filters.minPrice, filters.maxPrice]}
          prefix={range.prefix}
          onChange={([minPrice, maxPrice]) => onChange({ ...filters, minPrice, maxPrice })}
        />
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Availability" defaultOpen>
        {radios("availability", [{ value: "", label: "All cars" }, { value: "in-stock", label: "In stock" }, { value: "out-of-stock", label: "Out of stock" }])}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Brand" defaultOpen>
        {checkboxes("brand", fromOptions(options?.brands))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Models" defaultOpen>
        {checkboxes("model", (options?.models ?? []).map((model) => ({ value: model, label: model })))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Body type" defaultOpen>
        {checkboxes("bodyType", fromOptions(options?.bodyTypes))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Color">
        {checkboxes("color", fromOptions(options?.colors))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Fuel type">
        {checkboxes("fuelType", fromOptions(options?.fuelTypes))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Category">
        {checkboxes("category", fromOptions(options?.categories))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Warranty">
        {checkboxes("warranty", fromOptions(options?.warranties))}
      </CatalogFilterGroup>
      <CatalogFilterGroup title="Condition">
        {radios("condition", [{ value: "", label: "Any condition" }, ...fromOptions(options?.conditions)])}
      </CatalogFilterGroup>
    </form>
  );
}

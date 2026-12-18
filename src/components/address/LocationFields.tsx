import { useId, type ReactNode } from "react";
import { useGetAreasQuery, useGetCitiesQuery, useGetCountriesQuery, useGetPostOfficesQuery, useGetRegionsQuery } from "../../redux/fetchers/account/locationApi";
import { OTHER_CITY, type LocationValue } from "./addressFormat";

interface Props {
  value: LocationValue;
  onChange: (value: LocationValue) => void;
  /** Field wrapper class: "admin-field" in the dashboard, "shop-field" in the storefront. */
  fieldClass: string;
  /** Wraps two fields side by side. */
  rowClass: string;
  disabled?: boolean;
}

/** Countries shown first, above the alphabetical list. */
const PINNED = ["BD", "US", "GB", "CA", "AE", "IN"];

/**
 * Country → region → city (→ area in Bangladesh) dropdowns. Each level loads when its parent
 * is chosen, and changing a level clears the ones below it. Outside Bangladesh a city that is
 * not listed can be typed. Bangladeshi postal codes are suggested from the area's post offices.
 */
export default function LocationFields({ value, onChange, fieldClass, rowClass, disabled }: Props) {
  const id = useId();
  const { data: countries = [], isLoading: countriesLoading } = useGetCountriesQuery();
  const country = countries.find((item) => item.code === value.countryCode);
  const { data: regions = [], isFetching: regionsLoading } = useGetRegionsQuery(value.countryCode, { skip: !value.countryCode });
  const { data: cities = [], isFetching: citiesLoading } = useGetCitiesQuery(value.regionCode, { skip: !value.regionCode });
  const hasArea = Boolean(country?.levels.area);
  const realCity = value.cityCode && value.cityCode !== OTHER_CITY ? value.cityCode : "";
  const { data: areas = [], isFetching: areasLoading } = useGetAreasQuery(realCity, { skip: !hasArea || !realCity });
  const { data: postOffices = [] } = useGetPostOfficesQuery(value.areaCode, { skip: !country?.postOffices || !value.areaCode });

  const levels = country?.levels ?? { region: "State / Province", city: "City", area: null };
  const set = (patch: Partial<LocationValue>) => onChange({ ...value, ...patch });
  const pinned = PINNED.map((code) => countries.find((item) => item.code === code)).filter((item) => item !== undefined);
  const others = countries.filter((item) => !PINNED.includes(item.code));
  const needsRegion = regions.length > 0;
  // With no list for the region (or no regions at all), the city is typed.
  const noCityList = (!regionsLoading && !needsRegion) || (Boolean(value.regionCode) && !citiesLoading && cities.length === 0);
  const cityTyped = !hasArea && (value.cityCode === OTHER_CITY || noCityList);
  // Lower levels stay on screen, disabled, until the level above them is chosen.
  const cityWaiting = needsRegion && !value.regionCode;
  const areaWaiting = !realCity;
  const placeholder = (loading: boolean, label: string, waitingFor?: string) =>
    loading ? "Loading…" : waitingFor ? `Select ${waitingFor.toLowerCase()} first` : `Select ${label.toLowerCase()}`;

  // Fields are laid out two per row in order, so a level a country doesn't have leaves no gap.
  const fields: ReactNode[] = [
    <label key="country" className={fieldClass}>
      <span>Country *</span>
      <select value={value.countryCode} disabled={disabled || countriesLoading} required autoComplete="country"
        onChange={(event) => onChange({ countryCode: event.target.value, regionCode: "", cityCode: "", cityName: "", areaCode: "", postalCode: "" })}>
        {countriesLoading && <option value={value.countryCode}>Loading…</option>}
        {pinned.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        {pinned.length > 0 && <option disabled>──────────</option>}
        {others.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
    </label>,
  ];
  if (needsRegion || regionsLoading) fields.push(
    <label key="region" className={fieldClass}>
      <span>{levels.region} *</span>
      <select value={value.regionCode} disabled={disabled || regionsLoading} required autoComplete="address-level1"
        onChange={(event) => set({ regionCode: event.target.value, cityCode: "", cityName: "", areaCode: "", postalCode: "" })}>
        <option value="">{placeholder(regionsLoading, levels.region)}</option>
        {regions.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
    </label>,
  );
  if (!noCityList) fields.push(
    <label key="city" className={fieldClass}>
      <span>{levels.city} *</span>
      <select value={value.cityCode} disabled={disabled || citiesLoading || cityWaiting} required autoComplete="address-level2"
        onChange={(event) => set({ cityCode: event.target.value, cityName: "", areaCode: "", postalCode: "" })}>
        <option value="">{placeholder(citiesLoading, levels.city, cityWaiting ? levels.region : undefined)}</option>
        {cities.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
        {!hasArea && <option value={OTHER_CITY}>Other (type it)</option>}
      </select>
    </label>,
  );
  if (cityTyped) fields.push(
    <label key="city-name" className={fieldClass}>
      <span>{levels.city} name *</span>
      <input value={value.cityName} onChange={(event) => set({ cityName: event.target.value })} disabled={disabled} required minLength={2} maxLength={120} autoComplete="address-level2" />
    </label>,
  );
  if (hasArea) fields.push(
    <label key="area" className={fieldClass}>
      <span>{levels.area} *</span>
      <select value={value.areaCode} disabled={disabled || areasLoading || areaWaiting} required autoComplete="address-level3"
        onChange={(event) => set({ areaCode: event.target.value, postalCode: "" })}>
        <option value="">{placeholder(areasLoading, levels.area ?? "area", areaWaiting ? levels.city : undefined)}</option>
        {areas.map((item) => <option key={item.code} value={item.code}>{item.name}</option>)}
      </select>
    </label>,
  );
  fields.push(
    <label key="postal" className={fieldClass}>
      <span>{postOffices.length ? "Post office / postal code" : "Postal code"}</span>
      <input value={value.postalCode} onChange={(event) => set({ postalCode: event.target.value })} disabled={disabled} maxLength={20} autoComplete="postal-code"
        list={postOffices.length ? `${id}-post-offices` : undefined} placeholder={postOffices.length ? "Choose or type" : "Optional"} />
      {postOffices.length > 0 && (
        <datalist id={`${id}-post-offices`}>
          {postOffices.map((office) => <option key={`${office.name}-${office.code}`} value={office.code}>{office.name}</option>)}
        </datalist>
      )}
    </label>,
  );

  const rows: ReactNode[][] = [];
  for (let index = 0; index < fields.length; index += 2) rows.push(fields.slice(index, index + 2));
  return (
    <>
      {rows.map((row, index) => (
        <div key={index} className={rowClass}>
          {row}
          {row.length === 1 && <span />}
        </div>
      ))}
    </>
  );
}

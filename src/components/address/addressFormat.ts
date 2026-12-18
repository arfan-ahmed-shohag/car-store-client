import type { Address, AddressInput, LocationInput } from "../../types/api";

/** The editable location part of an address form; empty strings mean "not chosen". */
export interface LocationValue {
  countryCode: string;
  regionCode: string;
  cityCode: string;
  cityName: string;
  areaCode: string;
  postalCode: string;
}

/** The city dropdown's value when the city is typed instead of chosen. */
export const OTHER_CITY = "__other";

export const emptyLocation = (countryCode = "BD"): LocationValue => ({ countryCode, regionCode: "", cityCode: "", cityName: "", areaCode: "", postalCode: "" });

export const locationFromAddress = (address: Address): LocationValue => ({
  countryCode: address.countryCode,
  regionCode: address.regionCode ?? "",
  cityCode: address.cityCode ?? (address.cityName ? OTHER_CITY : ""),
  cityName: address.cityCode ? "" : address.cityName,
  areaCode: address.areaCode ?? "",
  postalCode: address.postalCode ?? "",
});

/** What the API expects: codes, or a typed city name when "Other" was chosen. */
export function toLocationInput(value: LocationValue): LocationInput {
  const typed = value.cityCode === OTHER_CITY || !value.cityCode;
  return {
    countryCode: value.countryCode,
    regionCode: value.regionCode || undefined,
    cityCode: typed ? undefined : value.cityCode,
    cityName: typed ? value.cityName.trim() || undefined : undefined,
    areaCode: value.areaCode || undefined,
    postalCode: value.postalCode.trim() || undefined,
  };
}

export interface AddressFormValue extends LocationValue {
  label: NonNullable<AddressInput["label"]>;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string;
  isDefault: boolean;
}

export const emptyAddressForm = (name = "", phone = ""): AddressFormValue => ({
  ...emptyLocation(),
  label: "home",
  recipientName: name,
  phone,
  line1: "",
  line2: "",
  isDefault: false,
});

export const addressFormFrom = (address: Address): AddressFormValue => ({
  ...locationFromAddress(address),
  label: address.label,
  recipientName: address.recipientName,
  phone: address.phone,
  line1: address.line1,
  line2: address.line2 ?? "",
  isDefault: address.isDefault,
});

export const toAddressInput = (form: AddressFormValue): AddressInput => ({
  ...toLocationInput(form),
  label: form.label,
  recipientName: form.recipientName.trim(),
  phone: form.phone.trim(),
  line1: form.line1.trim(),
  line2: form.line2.trim() || undefined,
  isDefault: form.isDefault,
});

const countryNames = typeof Intl.DisplayNames === "function" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
export const countryName = (code: string) => countryNames?.of(code) ?? code;

/** "House 1, Road 2, Gulshan (city), Dhaka, Dhaka 1212, Bangladesh" */
export function formatAddress(address: Pick<Address, "line1" | "line2" | "areaName" | "cityName" | "regionName" | "postalCode" | "countryCode">) {
  const place = [address.cityName, address.regionName && address.regionName !== address.cityName ? address.regionName : null].filter(Boolean).join(", ");
  return [address.line1, address.line2, address.areaName, [place, address.postalCode].filter(Boolean).join(" "), countryName(address.countryCode)]
    .filter(Boolean)
    .join(", ");
}

export const LABEL_NAMES: Record<AddressFormValue["label"], string> = { home: "Home", work: "Work", other: "Other" };

import type { OptionGroupKey } from "../../../../types/api";

export const optionGroups: { id: OptionGroupKey; name: string; singular: string; description: string }[] = [
  { id: "brands", name: "Brands", singular: "Brand", description: "The makes available in your collection. Brands with a logo appear on the home page." },
  { id: "categories", name: "Categories", singular: "Category", description: "Collections for different driving needs." },
  { id: "bodyTypes", name: "Body types", singular: "Body type", description: "Vehicle shapes and body styles." },
  { id: "fuelTypes", name: "Fuel types", singular: "Fuel type", description: "Power and fuel options for your cars." },
  { id: "transmissions", name: "Transmissions", singular: "Transmission", description: "Available transmission options." },
  { id: "conditions", name: "Conditions", singular: "Condition", description: "The condition options used on listings." },
  { id: "colors", name: "Colors", singular: "Color", description: "Colour names and swatches. Each product colour has its own photos and stock." },
  { id: "features", name: "Features", singular: "Feature", description: "Equipment and features buyers can explore." },
  { id: "warranties", name: "Warranty types", singular: "Warranty type", description: "Warranty labels for your product listings." },
  { id: "availability", name: "Availability", singular: "Availability status", description: "The availability states for your inventory." },
];

// Preview data for the admin screens. Replace these records with API results later.
export interface CatalogOption { id: string; name: string; active: boolean; color?: string }
export const optionGroups = [
  { id: "brands", name: "Brands", singular: "Brand", description: "The makes available in your collection." },
  { id: "categories", name: "Categories", singular: "Category", description: "Collections for different driving needs." },
  { id: "bodyTypes", name: "Body types", singular: "Body type", description: "Vehicle shapes and body styles." },
  { id: "fuelTypes", name: "Fuel types", singular: "Fuel type", description: "Power and fuel options for your cars." },
  { id: "transmissions", name: "Transmissions", singular: "Transmission", description: "Available transmission options." },
  { id: "conditions", name: "Conditions", singular: "Condition", description: "The condition options used on listings." },
  { id: "colors", name: "Colors", singular: "Color", description: "Color names and their matching swatches." },
  { id: "features", name: "Features", singular: "Feature", description: "Equipment and features buyers can explore." },
  { id: "warranties", name: "Warranty types", singular: "Warranty type", description: "Warranty labels for your product listings." },
  { id: "availability", name: "Availability", singular: "Availability status", description: "The availability states for your inventory." },
] as const;
export type OptionGroupId = typeof optionGroups[number]["id"];
export type CatalogOptions = Record<OptionGroupId, CatalogOption[]>;
const options = (group: string, names: string[]): CatalogOption[] => names.map((name, index) => ({ id: `${group}-${index + 1}`, name, active: true }));
export const initialCatalogOptions: CatalogOptions = {
  brands: options("brand", ["Toyota", "BMW", "Tesla", "Honda", "Ford", "Audi", "Mazda", "Hyundai"]),
  categories: options("category", ["Family", "Luxury", "Sports", "Everyday"]),
  bodyTypes: options("body", ["Sedan", "SUV", "Hatchback", "Coupe", "Convertible"]),
  fuelTypes: options("fuel", ["Petrol", "Diesel", "Hybrid", "Electric", "Plug-in Hybrid"]),
  transmissions: options("transmission", ["Automatic", "Manual", "CVT", "DCT"]),
  conditions: options("condition", ["New", "Used", "Reconditioned"]),
  colors: ["White", "Black", "Red", "Silver", "Blue"].map((name, index) => ({ id: `color-${index + 1}`, name, color: ["#f4f4f3", "#252525", "#bd2638", "#b7bec8", "#274e7a"][index], active: true })),
  features: options("feature", ["Sunroof", "Parking camera", "Leather seats", "Navigation", "Apple CarPlay", "Heated seats"]),
  warranties: options("warranty", ["No warranty", "Dealer warranty", "Manufacturer warranty"]),
  availability: options("availability", ["Available", "Reserved", "Sold"]),
};

export interface DemoProduct {
  id: string; name: string; sku: string; brandId: string; model: string; categoryId: string;
  bodyTypeId: string; fuelTypeId: string; transmissionId: string; conditionId: string; warrantyId: string;
  availabilityId: string; colorIds: string[]; featureIds: string[]; price: number; stock: number;
  year: number; mileage: number; engineSize: string; shortDescription: string; description: string;
  images: string[]; status: "Published" | "Draft";
}
const productRows = [
  ["Toyota Camry Hybrid", "Camry Hybrid", "camry-hybrid-4.webp", 48500, 8, "body-1", "fuel-3", "category-1"],
  ["BMW X5", "X5", "bmw-x5-3.webp", 125000, 3, "body-2", "fuel-1", "category-2"],
  ["Tesla Model S", "Model S", "model-s-2.webp", 98000, 5, "body-1", "fuel-4", "category-2"],
  ["Honda Civic Turbo", "Civic Turbo", "civic-turbo-1.webp", 36500, 12, "body-3", "fuel-1", "category-4"],
  ["Ford Mustang GT", "Mustang GT", "mustang-gt-2.webp", 89000, 2, "body-4", "fuel-1", "category-3"],
  ["Audi A4", "A4", "audi-a4-3.webp", 62000, 4, "body-1", "fuel-1", "category-2"],
  ["Mazda CX-5", "CX-5", "mazda-cx-5-2.webp", 46000, 0, "body-2", "fuel-1", "category-1"],
  ["Hyundai Sonata", "Sonata", "hyundai-sonata-2.webp", 39500, 7, "body-1", "fuel-1", "category-4"],
] as const;
export const initialProducts: DemoProduct[] = productRows.map(([name, model, image, price, stock, bodyTypeId, fuelTypeId, categoryId], index) => ({
  id: `demo-car-${index + 1}`, name, sku: `AS-${String(index + 101).padStart(4, "0")}`,
  brandId: `brand-${index + 1}`, model, categoryId, bodyTypeId, fuelTypeId,
  transmissionId: "transmission-1", conditionId: "condition-1", warrantyId: "warranty-2",
  availabilityId: stock === 0 ? "availability-3" : "availability-1", colorIds: [index === 2 ? "color-3" : "color-1"], featureIds: ["feature-2", "feature-5"],
  price, stock, year: 2025, mileage: 12000 + index * 2000, engineSize: "2.0 L",
  shortDescription: "Comfort, style and performance for your everyday drive.",
  description: "Explore a well-appointed cabin, practical features and a comfortable drive. Review the specifications and contact our team for details about this vehicle.",
  images: [`/images/new-arrivals/${image}`], status: index === 7 ? "Draft" : "Published",
}));

export interface DemoCustomer { id: string; name: string; email: string; location: string; joined: string; orders: number; spent: number; status: "Active" | "Inactive"; color: string }
export const initialCustomers: DemoCustomer[] = [
  { id: "customer-1", name: "Alex Morgan", email: "alex@example.test", location: "Dhaka", joined: "2026-10-02", orders: 3, spent: 156000, status: "Active", color: "peach" },
  { id: "customer-2", name: "Jamie Carter", email: "jamie@example.test", location: "Chattogram", joined: "2026-10-06", orders: 2, spent: 98000, status: "Active", color: "sage" },
  { id: "customer-3", name: "Taylor Reed", email: "taylor@example.test", location: "Sylhet", joined: "2026-10-09", orders: 1, spent: 125000, status: "Active", color: "sand" },
  { id: "customer-4", name: "Jordan Ellis", email: "jordan@example.test", location: "Dhaka", joined: "2026-10-14", orders: 2, spent: 89000, status: "Inactive", color: "lavender" },
  { id: "customer-5", name: "Casey Brooks", email: "casey@example.test", location: "Khulna", joined: "2026-10-21", orders: 1, spent: 36500, status: "Active", color: "peach" },
  { id: "customer-6", name: "Riley Parker", email: "riley@example.test", location: "Rajshahi", joined: "2026-10-24", orders: 0, spent: 0, status: "Active", color: "sage" },
];
export type DemoOrderStatus = "Pending" | "Processing" | "Delivered" | "Cancelled";
export interface DemoOrder { id: string; customerId: string; productId: string; date: string; status: DemoOrderStatus; payment: "Paid" | "Pending" | "Refunded"; total: number; quantity: number }
export const initialOrders: DemoOrder[] = [
  { id: "AS-2048", customerId: "customer-1", productId: "demo-car-1", date: "2026-10-28", status: "Processing", payment: "Paid", total: 48500, quantity: 1 },
  { id: "AS-2047", customerId: "customer-2", productId: "demo-car-3", date: "2026-10-28", status: "Pending", payment: "Pending", total: 98000, quantity: 1 },
  { id: "AS-2046", customerId: "customer-3", productId: "demo-car-2", date: "2026-10-27", status: "Delivered", payment: "Paid", total: 125000, quantity: 1 },
  { id: "AS-2045", customerId: "customer-4", productId: "demo-car-5", date: "2026-10-27", status: "Processing", payment: "Paid", total: 89000, quantity: 1 },
  { id: "AS-2044", customerId: "customer-5", productId: "demo-car-4", date: "2026-10-26", status: "Delivered", payment: "Paid", total: 36500, quantity: 1 },
  { id: "AS-2043", customerId: "customer-1", productId: "demo-car-6", date: "2026-10-25", status: "Cancelled", payment: "Refunded", total: 62000, quantity: 1 },
  { id: "AS-2042", customerId: "customer-2", productId: "demo-car-7", date: "2026-10-24", status: "Delivered", payment: "Paid", total: 46000, quantity: 1 },
  { id: "AS-2041", customerId: "customer-1", productId: "demo-car-8", date: "2026-10-23", status: "Pending", payment: "Pending", total: 39500, quantity: 1 },
];
export const revenuePeriods = {
  week: { label: "Last 7 days", range: "Oct 22–28, 2026", labels: ["Oct 22", "Oct 23", "Oct 24", "Oct 25", "Oct 26", "Oct 27", "Oct 28"], revenue: [48500, 36500, 89000, 62000, 46000, 125000, 98000], orders: [1, 1, 2, 1, 1, 3, 2] },
  month: { label: "This month", range: "Oct 1–28, 2026", labels: ["Oct 1", "Oct 5", "Oct 10", "Oct 15", "Oct 20", "Oct 25", "Oct 28"], revenue: [98000, 156000, 125000, 216500, 174000, 235000, 280000], orders: [3, 4, 4, 6, 5, 7, 9] },
  quarter: { label: "Last 3 months", range: "Aug 1–Oct 28, 2026", labels: ["Aug 1", "Aug 15", "Sep 1", "Sep 15", "Oct 1", "Oct 15", "Oct 28"], revenue: [195000, 286000, 248000, 345000, 310000, 425000, 510000], orders: [6, 8, 7, 10, 9, 12, 14] },
};
export type RevenuePeriod = keyof typeof revenuePeriods;
export const demoActivities = [
  { id: 1, title: "A new order is ready", description: "Alex placed an order for a Toyota Camry.", time: "12 min ago", type: "order" },
  { id: 2, title: "Payment received", description: "Payment confirmed for order #AS-2045.", time: "38 min ago", type: "payment" },
  { id: 3, title: "Inventory needs a look", description: "Ford Mustang GT has 2 vehicles remaining.", time: "1 hour ago", type: "stock" },
  { id: 4, title: "A new customer joined", description: "Riley created an AutoSphere account.", time: "2 hours ago", type: "customer" },
];
export const money = (value: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(value);
export const displayDate = (value: string) => new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(`${value}T12:00:00Z`));

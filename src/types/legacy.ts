/**
 * Product shape of the retired MongoDB API. Only screens that have not been moved to
 * the NestJS API yet still use it; delete this file once they are migrated.
 */
export interface Cars {
  _id: string;
  name: string;
  brand: string;
  model: string;
  releaseYear: Date;
  price: number;
  category: string;
  description: string;
  quantity: number;
  inStock: boolean;
  color: string;
  bodyType: string;
  transmission: string;
  fuelType: string;
  engineSize: string;
  images: [string];
  mileage: string;
  features: [string];
  tags: [string];
  warranty: string;
}

export type ServiceSlug = string;

export type ServiceDTO = {
  slug: ServiceSlug;
  name: string;
  duration_min: number;
  price: number;
  description: string;
  includes: string[];
};
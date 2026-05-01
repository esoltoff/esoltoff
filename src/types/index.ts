export type ProductLite = {
  id: string;
  slug: string;
  sku: string;
  name: string;
  category: string;
  collection: string | null;
  description: string;
  priceCents: number;
  imageUrl: string | null;
  attributes: Record<string, string | number>;
};

export type CartLine = {
  productId: string;
  slug: string;
  sku: string;
  name: string;
  unitPriceCents: number;
  quantity: number;
};

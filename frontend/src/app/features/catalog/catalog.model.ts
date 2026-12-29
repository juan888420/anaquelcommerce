export interface Category {
  id: number;
  name: string;
  slug: string;
}

/** Optional criteria of the product list. An absent or empty value means no filter. */
export interface ProductFilter {
  text?: string;
  /** Category slug. */
  category?: string;
}

export interface ProductSummary {
  id: number;
  name: string;
  slug: string;
  price: number;
  imageUrl: string | null;
  category: Category;
}

export interface ProductDetail extends ProductSummary {
  description: string | null;
}

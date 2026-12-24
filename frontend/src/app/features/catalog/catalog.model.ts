export interface Category {
  id: number;
  name: string;
  slug: string;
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

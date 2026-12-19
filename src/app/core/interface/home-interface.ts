export interface Feature {
  id: string;
  title: string;
  description: string;
  icon: string; // FontAwesome class
}

export interface ProductInterface {
  id: number;
  created_at: string;
  title: string;
  description: string;
  category: string;
  image_url: string;
  price: number;
  old_price: number;
  discount_amount: null;
  tag: string;
  offer_items: null;
  is_featured_home: boolean;
  is_best_seller: boolean;
  sales_count: number;
  is_weighted: boolean;
}

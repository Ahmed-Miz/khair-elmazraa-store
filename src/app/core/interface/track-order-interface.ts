export interface TrackOrderInterface {
  id: number;
  created_at: string;
  customer_name: string;
  phone: string;
  area: string;
  address: string;
  notes: null;
  payment_method: string;
  total_price: number;
  order_items: Orderitem[];
  status: string;
  guest_id: string;
  traffic_source: string;
  estimated_total: number;
  weight_diff_total: number;
  weight_status: string;
  price_diff_total: number;
  cleaning_fee_total: number;
  delivery_fee: number;
  delivered_at: string;
}

interface Orderitem {
  price: number;
  title: string;
  offer_id: null;
  quantity: number;
  image_url: string;
  item_total: number;
  price_diff: number;
  product_id: number;
  unit_count: number;
  weight_diff: number;
  cleaning_fee: number;
  actual_weight: number;
}

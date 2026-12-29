export interface StockItem {
  id: string;
  name: string;
  category: string;
  quantity: number;
  unit: string;
  minLevel: number;

  // Additional product information
  brand?: string;
  barcode?: string;
  imageUrl?: string;
  bottleSize?: number;
  caseSize?: number;
  source?: 'manual' | 'api';
}

// Stock locations
export type StockLocation =
  | 'Upstairs Bar'
  | 'Downstairs Bar'
  | 'Spirit Room';

// Individual product count
export interface StockCount {
  productId: string;
  location: StockLocation;
  cases: number;
  bottles: number;
}

// Stocktake record
export interface Stocktake {
  id: string;
  openingDate: string;
  closingDate?: string;
  status: 'draft' | 'completed';
  counts: StockCount[];
}

// Delivery record
export interface Delivery {
  id: string;
  productId: string;
  date: string;
  cases: number;
  bottles: number;
  totalBottles: number;
}
export interface DeliveryReview {
  deliveryId: string;
  openingStocktakeId: string;
  closingStocktakeId: string;
  decision: 'include' | 'exclude';
  deliveryDate: string;
  productId: string;
  totalBottles: number;
}
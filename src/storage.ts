import AsyncStorage from '@react-native-async-storage/async-storage';
import { Delivery, StockItem, Stocktake, DeliveryReview } from './types';

const KEY = 'stock_items';

export async function loadItems(): Promise<StockItem[]> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveItems(items: StockItem[]) {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

// Stocktake storage
const STOCKTAKE_KEY = 'stocktakes';

export async function loadStocktakes(): Promise<Stocktake[]> {
  const raw = await AsyncStorage.getItem(STOCKTAKE_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveStocktakes(stocktakes: Stocktake[]) {
  await AsyncStorage.setItem(
    STOCKTAKE_KEY,
    JSON.stringify(stocktakes)
  );
}

// Delivery storage
const DELIVERY_KEY = 'deliveries';

export async function loadDeliveries(): Promise<Delivery[]> {
  const raw = await AsyncStorage.getItem(DELIVERY_KEY);
  return raw ? JSON.parse(raw) : [];
}

export async function saveDeliveries(deliveries: Delivery[]) {
  await AsyncStorage.setItem(
    DELIVERY_KEY,
    JSON.stringify(deliveries)
  );
}
// Delivery review storage
const DELIVERY_REVIEWS_KEY = 'delivery_reviews';

export async function loadDeliveryReviews(): Promise<
  DeliveryReview[]
> {
  const data = await AsyncStorage.getItem(
    DELIVERY_REVIEWS_KEY
  );

  return data ? JSON.parse(data) : [];
}

export async function saveDeliveryReviews(
  reviews: DeliveryReview[]
): Promise<void> {
  await AsyncStorage.setItem(
    DELIVERY_REVIEWS_KEY,
    JSON.stringify(reviews)
  );
}
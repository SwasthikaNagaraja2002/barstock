export interface ApiProduct {
  code: string;
  product_name?: string;
  brands?: string;
  image_front_url?: string;
  quantity?: string;
  categories?: string;
}

const API_URL = 'https://world.openfoodfacts.net';

// Replace with your project contact information
const APP_AGENT = 'StockSmart/1.0 (20033572@mydbs.ie)';

export async function searchProducts(
  query: string
): Promise<ApiProduct[]> {
  if (!query.trim()) {
    return [];
  }

  const url =
    `${API_URL}/cgi/search.pl` +
    `?search_terms=${encodeURIComponent(query.trim())}` +
    `&search_simple=1` +
    `&action=process` +
    `&json=1` +
    `&page_size=20` +
    `&fields=code,product_name,brands,image_front_url,quantity,categories`;

  const response = await fetch(url, {
    headers: {
      'User-Agent': APP_AGENT,
      Authorization: 'Basic b2ZmOm9mZg==',
    },
  });

  if (!response.ok) {
    throw new Error('Unable to search for products.');
  }

  const data = await response.json();

  return (data.products ?? []).filter(
    (product: ApiProduct) =>
      product.code && product.product_name
  );
}

export async function getProductByBarcode(
  barcode: string
): Promise<ApiProduct | null> {
  const cleanBarcode = barcode.trim();

  if (!/^\d{8,14}$/.test(cleanBarcode)) {
    throw new Error('Please enter a valid barcode.');
  }

  const response = await fetch(
    `${API_URL}/api/v3.6/product/${cleanBarcode}.json` +
      '?fields=code,product_name,brands,image_front_url,quantity,categories',
    {
      headers: {
        'User-Agent': APP_AGENT,
        Authorization: 'Basic b2ZmOm9mZg==',
      },
    }
  );

  if (response.status === 404) {
    return null;
  }

  if (!response.ok) {
    throw new Error('Unable to find product.');
  }

  const data = await response.json();

  return data.product ?? null;
}
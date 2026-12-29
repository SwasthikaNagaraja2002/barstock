import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ApiProduct,
  searchProducts,
} from '../../services/productsApi';
import {
  loadDeliveries,
  loadItems,
  loadStocktakes,
  saveItems,
} from '../../storage';
import { StockItem } from '../../types';

const COLORS = {
  primary: '#19233C',
  accent: '#B5A7E2',
  light: '#EAE5FA',
  background: '#F4F5FA',
  muted: '#687187',
  white: '#FFFFFF',
  border: '#DFE2EA',
};

const categories = [
  'All',
  'Spirits',
  'Beer',
  'Wine',
  'Soft Drinks',
  'Other',
];

export default function CatalogueScreen() {
  const [products, setProducts] = useState<StockItem[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [apiSearch, setApiSearch] = useState('');
  const [apiResults, setApiResults] = useState<ApiProduct[]>([]);
  const [loading, setLoading] = useState(false);
  const [apiModal, setApiModal] = useState(false);

  const [formModal, setFormModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<StockItem | null>(null);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [productCategory, setProductCategory] = useState('Spirits');
  const [bottleSize, setBottleSize] = useState('');
  const [caseSize, setCaseSize] = useState('');


  useFocusEffect(
    useCallback(() => {
      refreshProducts();
    }, []) 
  );

  async function refreshProducts() {
    try {
      const items = await loadItems();
      setProducts(items);
    } catch {
      Alert.alert('Error', 'Unable to load products.');
    }
  }

  const filteredProducts = products.filter((product) => {
    const matchesSearch = `${product.name} ${product.brand ?? ''}`
      .toLowerCase()
      .includes(search.toLowerCase());

    const matchesCategory =
      category === 'All' || product.category === category;

    return matchesSearch && matchesCategory;
  });

  async function handleApiSearch() {
    if (!apiSearch.trim()) {
      Alert.alert('Error', 'Please enter a product name.');
      return;
    }

    setLoading(true);
    setApiResults([]);

    try {
      const results = await searchProducts(apiSearch);
      setApiResults(results);
      
      if (results.length === 0) {
        Alert.alert(
          'No Results', 
          'Try another name or add the product manually.');
        }
      } catch {
        Alert.alert('Connection Error', 
          'Unable to search the online database.'
        );
      } finally {
        setLoading(false);
      }
    }

    function openManualForm() {
      setEditingProduct(null);
      setName('');
      setBrand('');
      setProductCategory('Spirits');
      setBottleSize('');
      setCaseSize('');
      setFormModal(true);
    }

    function openEditForm(product: StockItem) {
      setEditingProduct(product);
      setName(product.name);
      setBrand(product.brand ?? '');
      setProductCategory(product.category);
      setBottleSize(String(product.bottleSize ?? ''));
      setCaseSize(String(product.caseSize ?? ''));
      setFormModal(true);
    }

    function importProduct(product: ApiProduct) {
      if (
        products.some(
          (item) => item.barcode === product.code
        )
      ) {
        Alert.alert(
          'Already added',
          'This product is already in your catalogue.'
        );
        return;
      }

      const newProduct: StockItem = {
        id: Date.now().toString(),
        name: product.product_name ?? '',
        brand: product.brands ?? '',
        barcode: product.code,
        imageUrl: product.image_front_url,
        category: 'Other',
        quantity: 0,
        unit: 'bottles',
        minLevel: 0,
        source: 'api',
      };

      setApiModal(false);
      openEditForm(newProduct);
    }

    async function deleteProduct(product: StockItem) {
      try {
        const [deliveries, stocktakes] = await Promise.all([
          loadDeliveries(),
          loadStocktakes(),
        ]);

        const hasDeliveries = deliveries.some(
          delivery => delivery.productId === product.id
        );

        const hasStocktakes = stocktakes.some(
          stocktake =>
            stocktake.counts.some(
              count => count.productId === product.id
            )
        );

            if (hasDeliveries || hasStocktakes) {
              Alert.alert(
                'Cannot delete product',
                'This product is associated with existing deliveries or stocktakes. Deleting it would affect your stock history.'
              );

              return;
            }

            Alert.alert(
              'Delete product',
              `Are you sure you want to delete ${product.name}?`,
              [
                {
                  text: 'Cancel',
                  style: 'cancel',
                },
                {
                  text: 'Delete',
                  style: 'destructive',
                  onPress: async () => {
                    try {
                      const items = await loadItems();

                      const updatedProducts = items.filter(
                        item => item.id !== product.id
                      );

                      await saveItems(updatedProducts);
                      setProducts(updatedProducts);

                      Alert.alert(
                        'Product deleted',
                        'The product has been successfully deleted.'
                      );
                    } catch {
                      Alert.alert(
                        'Error',
                        'Unable to delete product.'
                      );
                    }
                  },
                },
              ]
            );

  } catch {
    Alert.alert(
      'Error',
      'Unable to verify product history.'
      );   
    }
  }

    async function handleSaveProduct() {
      const size = Number(bottleSize);
      const pack = Number(caseSize);

      if (!name.trim()) {
        Alert.alert('Required','Please enter a product name.');
          return;
      }

      if (!Number.isFinite(size) || size <= 0) {
        Alert.alert('Invalid size', 'Enter the bottle size in milliliters.');
        return;
      }
      
      if (!Number.isInteger(pack) || pack < 1) {
        Alert.alert('Invalid case size', 'Enter the case size as a whole number.');
        return;
      }
      // Protect historical stock calculations
      if (
        editingProduct &&
        products.some(item => item.id === editingProduct.id) &&
        editingProduct.caseSize !== pack
      ) {
        try {
          const [stocktakes, deliveries] = await Promise.all([
            loadStocktakes(),
            loadDeliveries(),
          ]);

          const hasStockHistory = stocktakes.some(
            stocktake =>
              stocktake.counts.some(
                count => count.productId === editingProduct.id
              )
          );

          const hasDeliveryHistory = deliveries.some(
            delivery => delivery.productId === editingProduct.id
          );

          if (hasStockHistory || hasDeliveryHistory) {
            Alert.alert(
              'Cannot change case size',
              'This product has existing stock records. Changing its case size could affect historical calculations.'
            );

            return;
          }
        } catch {
          Alert.alert(
            'Error',
            'Unable to verify product history.'
          );

          return;
        }
      }

      const product: StockItem = {
        ...editingProduct,
        id: editingProduct?.id ?? Date.now().toString(),
        name: name.trim(),
        brand: brand.trim(),
        category: productCategory,
        bottleSize: size,
        caseSize: pack,
        quantity: editingProduct?.quantity ?? 0,
        unit: editingProduct?.unit ?? 'bottles',
        minLevel: editingProduct?.minLevel ?? 0,
        source: editingProduct?.source ?? 'manual',
      };

      const exists = products.some(
        (item) => item.id === product.id
      );

      const updatedProducts = exists 
        ? products.map((item) =>
          item.id === product.id ? product : item
         )
        : [...products, product];

        try {
          await saveItems(updatedProducts);
          setProducts(updatedProducts);
          setFormModal(false);
        } catch {
          Alert.alert('Error', 'Unable to save product.');
        }
      }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView 
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      >
        {/* Header */}
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>Products</Text>
            <Text style={styles.subtitle}>Manage your product inventory</Text>
          </View>

          <Pressable
            style={styles.addButton}
            onPress={openManualForm}
            >
              <Ionicons
              name="add"
              size={28}
              color={COLORS.white}
              />
            </Pressable>
        </View>

        {/* Local Search  */}
        <View style={styles.searchBox}>
          <Ionicons
            name="search-outline"
            size={22}
            color={COLORS.muted}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={COLORS.muted}
            value={search}
            onChangeText={setSearch}
          />
        </View>


        {/* Online Database */}
        <View style={styles.apiCard}>
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.apiTitle}>
                Find a new product
              </Text>
              <Text style={styles.apiSubtitle}>
                Search the online product database.
              </Text>
          </View>

          <Ionicons
            name="globe-outline"
            size={30}
            color={COLORS.accent}
          />
        </View>

        <Pressable
          style={styles.primaryButton}
          onPress={() => setApiModal(true)}
          >
            <Ionicons
              name="search-outline"
              size={20}
              color={COLORS.primary}
            />
            <Text style={styles.buttonText}>
              Search online
            </Text>
          </Pressable>
      </View>

      {/* Category Filters */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categories}
        >
         {categories.map((item) => (
          <Pressable
            key={item}
            onPress={() => setCategory(item)}
            style={[
              styles.category,
              category === item && styles.activeCategory,
            ]}
            >
              <Text 
                style={[
                  styles.categoryText,
                  category === item && {
                    color: COLORS.white,
                  },
                ]}
                >
                  {item}
                </Text>
            </Pressable>
         ))}
        </ScrollView>

        {/* Product List */}
        <View style={styles.header}>
          <Text style={styles.sectionTitle}>
            Your Products
            </Text>

            <Text style={styles.subtitle}>
              {filteredProducts.length} product
            </Text>
        </View>

        {filteredProducts.length === 0 ? (
          <View style={styles.emptyCard}>
            <Ionicons
              name="cube-outline"
              size={42}
              color={COLORS.muted}
            />
            <Text style={styles.sectionTitle}>
              No products found
            </Text>
            <Text style={styles.subtitle}>
              Add a product to get started.
              </Text>
          </View>
        ) : (
            filteredProducts.map((product) => (
              <View
                key={product.id}
                style={styles.productCardContainer}
              >
              <View style={styles.productInfo}>
                <View style={styles.productIcon}>
                  {product.imageUrl ? (
                    <Image
                      source={{ uri: product.imageUrl }}
                      style={styles.productImage}
                      resizeMode="contain"
                    />
                  ) : (
                    <Ionicons
                      name="cube-outline"
                      size={28}
                      color={COLORS.primary}
                    />
                  )}
              </View>

              <View style={{ flex: 1, gap: 4 }}>
                <Text style={styles.productName}>
                  {product.name}
                </Text>

                <Text style={styles.subtitle}>
                  {product.category} ·{' '}
                  {product.bottleSize ?? '—'} ml
                </Text>

                <Text style={styles.smallText}>
                  {product.caseSize ?? '—'} bottles per case
                </Text>
              </View>
            </View>

            {/* Product Actions */}
            <View style={styles.productActions}>
              <Pressable
                style={styles.editButton}
                onPress={() => openEditForm(product)}
              >
                <Ionicons
                  name="create-outline"
                  size={20}
                  color={COLORS.primary}
                />

                <Text style={styles.actionText}>
                  Edit
                </Text>
              </Pressable>

              <Pressable
                style={styles.deleteButton}
                onPress={() => deleteProduct(product)}
              >
                <Ionicons
                  name="trash-outline"
                  size={20}
                  color="#DC2626"
                />

                <Text style={styles.deleteText}>
                  Delete
                </Text>
              </Pressable>
            </View>
          </View>
          ))
        )}

        <Pressable
          style={styles.secondaryButton}
          onPress={openManualForm}
          >
            <Ionicons
              name="add"
              size={22}
              color={COLORS.primary}
            />
            <Text style={styles.buttonText}>
              Add product manually
            </Text>
          </Pressable>
    </ScrollView>

    {/* API Search Modal */}
    <Modal 
      visible={apiModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setApiModal(false)}
    >
      <SafeAreaView style={styles.container}>
        <ScrollView
          contentContainerStyle={styles.modalContent}
          keyboardShouldPersistTaps="handled"
          >
            <View style={styles.header}>
              <Text style={styles.sectionTitle}>
                Search Online
                </Text> 

                <Pressable onPress={() => setApiModal(false)}>
                  <Ionicons
                    name="close"
                    size={28}
                    color={COLORS.primary}
                  />
                </Pressable>
            </View>

            <Text style={styles.subtitle}>
              Powered by Open Food Facts.
            </Text>

            <TextInput
              style={styles.formInput}
              placeholder="e.g. Coca-Cola"
              value={apiSearch}
              onChangeText={setApiSearch}
              onSubmitEditing={handleApiSearch}
            />

            <Pressable
              style={styles.primaryButton}
              onPress={handleApiSearch}
              disabled={loading}
            >
              <Text style={styles.buttonText}>
                {loading ? 'Searching...' : 'Search'}
              </Text>
            </Pressable>

            {loading && (
              <ActivityIndicator
                size="large"
                color={COLORS.primary}
              />
            )}

            {apiResults.map((product, index) => (
              <Pressable
                key={`$product.code}-$ {index}`}
                style={styles.productCard}
                onPress={() => importProduct(product)}
                >
                  <View style={styles.productIcon}>
                    {product.image_front_url ? (
                      <Image
                        source={{
                          uri: product.image_front_url,
                        }}
                        style={styles.productImage}
                        resizeMode="contain"
                      />
                    ) : (
                      <Ionicons 
                        name="cube-outline"
                        size={28}
                        color={COLORS.primary}
                      />
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={styles.productName}>
                      {product.product_name || 'Unnamed Product'}
                    </Text>
                    <Text style={styles.subtitle}>
                      {product.brands} {product.quantity}
                      </Text>
                  </View>

                  <Ionicons
                    name="add-circle-outline"
                    size={26}
                    color={COLORS.primary}
                  />
                </Pressable>
            ))}
          </ScrollView>
      </SafeAreaView>    
    </Modal>

    {/* Add/Edit Product Modal*/}
    <Modal 
      visible={formModal}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={() => setFormModal(false)}
      >
        <SafeAreaView style={styles.container}>
          <ScrollView
            style={{ flex: 1 }}
            automaticallyAdjustKeyboardInsets={true}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={styles.modalContent}
          >
              <View style={styles.header}>
                <Text style={styles.sectionTitle}>
                  {editingProduct &&
                  products.some(
                    (p) => p.id === editingProduct.id
                  )
                    ? 'Edit product'
                    : 'Add product'}
                </Text>

                <Pressable onPress={() => setFormModal(false)}>
                  <Ionicons
                    name="close"
                    size={28}
                    color={COLORS.primary}
                    />
                </Pressable>
              </View>

              <Text style={styles.label}>Product Name</Text>
              <TextInput
                style={styles.formInput}
                value={name}
                onChangeText={setName}
                placeholder="Smirnoff Vodka"
              />
                          <Text style={styles.label}>Brand</Text>
            <TextInput
              style={styles.formInput}
              value={brand}
              onChangeText={setBrand}
              placeholder="Smirnoff"
            />
                        <Text style={styles.label}>Category</Text>

            <View style={styles.categoryWrap}>
              {categories
                .filter((item) => item !== 'All')
                .map((item) => (
                  <Pressable
                    key={item}
                    onPress={() => setProductCategory(item)}
                    style={[
                      styles.category,
                      productCategory === item &&
                        styles.activeCategory,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        productCategory === item && {
                          color: COLORS.white,
                        },
                      ]}
                    >
                      {item}
                    </Text>
                  </Pressable>
                ))}
            </View>

            <Text style={styles.label}>Bottle size (ml)</Text>
            <TextInput
              style={styles.formInput}
              value={bottleSize}
              onChangeText={setBottleSize}
              keyboardType="numeric"
              placeholder="700"
            />

            <Text style={styles.label}>Bottles per case</Text>
            <TextInput
              style={styles.formInput}
              value={caseSize}
              onChangeText={setCaseSize}
              keyboardType="number-pad"
              placeholder="6"
            />

            <Pressable
              style={styles.primaryButton}
              onPress={handleSaveProduct}
            >
              <Ionicons
                name="checkmark"
                size={22}
                color={COLORS.primary}
              />
              <Text style={styles.buttonText}>
                Save product
              </Text>
            </Pressable>
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 150,
    gap: 20,
  },
  modalContent: {
    padding: 20,
    paddingBottom: 50,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 14,
    color: COLORS.muted,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.primary,
  },
  addButton: {
    backgroundColor: COLORS.primary,
    width: 48,
    height: 48,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 16,
    height: 52,
    gap: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    color: COLORS.primary,
  },
  apiCard: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 18,
    gap: 18,
  },
  apiTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.white,
  },
  apiSubtitle: {
    fontSize: 13,
    color: COLORS.light,
    marginTop: 6,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 14,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 8,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: COLORS.primary,
  },
  categories: {
    gap: 8,
  },
  categoryWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  category: {
    backgroundColor: COLORS.light,
    borderRadius: 25,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  activeCategory: {
    backgroundColor: COLORS.primary,
  },
  categoryText: {
    fontSize: 13,
    fontWeight: '600',
    color: COLORS.primary,
  },
  productCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 14,
    gap: 14,
  },
  productIcon: {
    width: 58,
    height: 66,
    borderRadius: 14,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productImage: {
    width: 48,
    height: 58,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  smallText: {
    fontSize: 12,
    color: COLORS.muted,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 30,
    alignItems: 'center',
    gap: 10,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  formInput: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    color: COLORS.primary,
  },
  productCardContainer: {
  backgroundColor: COLORS.white,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: COLORS.border,
  padding: 14,
  gap: 14,
},

productInfo: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 14,
},

productActions: {
  flexDirection: 'row',
  gap: 10,
  borderTopWidth: 1,
  borderTopColor: COLORS.border,
  paddingTop: 12,
},

editButton: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: COLORS.light,
  borderRadius: 12,
  padding: 12,
  gap: 8,
},

deleteButton: {
  flex: 1,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: '#FEF2F2',
  borderRadius: 12,
  padding: 12,
  gap: 8,
},

actionText: {
  fontSize: 14,
  fontWeight: '600',
  color: COLORS.primary,
},

deleteText: {
  fontSize: 14,
  fontWeight: '600',
  color: '#DC2626',
},
});
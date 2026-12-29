import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

 import { loadItems, loadStocktakes, saveStocktakes } from '../../storage';
import { StockCount, StockItem, StockLocation, Stocktake } from '../../types';

 const COLORS = {
  primary: '#19233C',
  accent: '#B5A7E2',
  light: '#EAE5FA',
  background: '#F3F4F9',
  white: '#FFFFFF',
  muted: '#687187',
  border: '#DDE0E8',
};

const LOCATIONS: StockLocation[] = [
  'Upstairs Bar',
  'Downstairs Bar',
  'Spirit Room',
];

const CATEGORIES = [
  'All',
  'Spirits',
  'Beer',
  'Wine',
  'Soft Drinks',
  'Other',
];

type CountInput = {
  cases: string,
  bottles: string;
};

type CountInputs = Record<string, CountInput>;

export default function StockCountScreen() {
  const [products, setProducts] = useState<StockItem[]>([]);
  const [stocktakes, setStocktakes] = useState<Stocktake[]>([]);
  const [draft, setDraft] = useState<Stocktake | null>(null);
  const [location, setLocation] =
    useState<StockLocation>('Upstairs Bar');

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [inputs, setInputs] = useState<CountInputs>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [calculatorProduct, setCalculatorProduct] = 
    useState<StockItem | null>(null);

  const [rows, setRows] = useState('');
  const [columns, setColumns] = useState('');

    // Unique key for each product and location
  function countKey(productId: string, place: StockLocation) {
    return `${place}-${productId}`;
  }

  // Load saved products and existing stocktake
  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          setLoading(true);

          const [savedProducts, savedStocktakes] =
            await Promise.all([
              loadItems(),
              loadStocktakes(),
            ]);

          setProducts(savedProducts);
          setStocktakes(savedStocktakes);

          const activeDraft = savedStocktakes.find(
            item => item.status === 'draft'
          );

          setDraft(activeDraft ?? null);

          const savedInputs: CountInputs = {};

          activeDraft?.counts.forEach(count => {
            savedInputs[
              countKey(count.productId, count.location)
            ] = {
              cases: String(count.cases),
              bottles: String(count.bottles),
            };
          });

          setInputs(savedInputs);
        } catch {
          Alert.alert('Error', 'Unable to load stock data.');
        } finally {
          setLoading(false);
        }
      }
      
      loadData();
    }, [])
  );

    // Create a new draft stocktake
  async function startStocktake() {
    if (saving || draft) return;

    try {
      setSaving(true);

      const newDraft: Stocktake = {
        id: Date.now().toString(),
        openingDate: new Date().toISOString(),
        status: 'draft',
        counts: [],
      };

      const updated = [...stocktakes, newDraft];

      await saveStocktakes(updated);

      setStocktakes(updated);
      setDraft(newDraft);
      setInputs({});
    } catch {
      Alert.alert('Error', 'Unable to start stocktake.');
    } finally {
      setSaving(false);
    }
  }

    // Get the current product count
  function getCount(productId: string): CountInput {
    return inputs[countKey(productId, location)] ?? {
      cases: '',
      bottles: '',
    };
  }

  // Update cases or loose bottles
  function updateCount(
    productId: string,
    field: 'cases' | 'bottles',
    value: string
  ) {
    const cleaned = value.replace(',', '.');

    const valid =
      field === 'cases'
        ? /^\d*$/.test(cleaned)
        : /^\d*(\.\d{0,2})?$/.test(cleaned);

    if (!valid) return;

    const key = countKey(productId, location);

    setInputs(previous => ({
      ...previous,
      [key]: {
        ...(previous[key] ?? {
          cases: '',
          bottles: '',
        }),
        [field]: cleaned,
      },
    }));
  }

    // Calculate total bottle equivalents
  function totalBottles(product: StockItem) {
    const count = getCount(product.id);

    const cases = Number(count.cases) || 0;
    const bottles = Number(count.bottles) || 0;
    const caseSize = product.caseSize ?? 1;

    return Number(
      (cases * caseSize + bottles).toFixed(2)
    );
  }

  // Filter products
  const filteredProducts = products.filter(product => {
    const query = search.trim().toLowerCase();

    const matchesSearch =
      product.name.toLowerCase().includes(query) ||
      (product.brand ?? '').toLowerCase().includes(query);

    const matchesCategory =
      category === 'All' ||
      product.category === category;

    return matchesSearch && matchesCategory;
  });

  // Check whether a product has a valid count
  function isCounted(
    productId: string,
    place: StockLocation
  ) {
    const input = inputs[countKey(productId, place)];

    if (!input) return false;

    if (input.cases === '' && input.bottles === '') {
      return false;
    }

    const cases = Number(input.cases);
    const bottles = Number(input.bottles);

    return (
      Number.isSafeInteger(cases) &&
      cases >= 0 &&
      Number.isFinite(bottles) &&
      bottles >= 0
    );
  }

  // Calculate progress for each location
  const locationProgress = LOCATIONS.map(place => {
    const counted = products.filter(product =>
      isCounted(product.id, place)
    ).length;

    return {
      location: place,
      counted,
      total: products.length,
      completed:
        products.length > 0 &&
        counted === products.length,
    };
  });

  // Calculate overall stocktake progress
  const totalRequiredCounts =
    products.length * LOCATIONS.length;

  const totalCompletedCounts = locationProgress.reduce(
    (sum, item) => sum + item.counted,
    0
  );

  const progressPercentage =
    totalRequiredCounts > 0
      ? Math.round(
          (totalCompletedCounts / totalRequiredCounts) * 100
        )
      : 0;

  const canComplete =
    totalRequiredCounts > 0 &&
    totalCompletedCounts === totalRequiredCounts;

  // Save all entered counts across the three Locations
  async function saveCounts(complete: boolean = false) {
    if (!draft || saving) return;

    if (complete && !canComplete) {
      Alert.alert(
        'Incomplete stocktake',
        'Please count all products in every location before completing the stocktake.'
      );
      return;
    }

    const counts: StockCount[] = [];

    for (const place of LOCATIONS) {
      for (const product of products) {
        const input = inputs[countKey(product.id, place)];

                if (!input) continue;

        if (input.cases === '' && input.bottles === '') {
          continue;
        }

        const cases = Number(input.cases);
        const bottles = Number(input.bottles);

        if (
          !Number.isInteger(cases) ||
          cases < 0 ||
          !Number.isFinite(bottles) ||
          bottles < 0
        ) {
          Alert.alert(
            'Invalid count',
            `Please check ${product.name} in ${place}.`
          );
          return;
        }

        counts.push({
          productId: product.id,
          location: place,
          cases,
          bottles,
        });
      }
    }

    try {
      setSaving(true);

      const updatedDraft: Stocktake = {
        ...draft,
        counts,
        status: complete ? 'completed' : 'draft',
        closingDate: complete
          ? new Date().toISOString()
          : undefined,
      };

      const updatedStocktakes = stocktakes.map(item =>
        item.id === draft.id ? updatedDraft : item
      );

      await saveStocktakes(updatedStocktakes);

      setStocktakes(updatedStocktakes);

      if (complete) {
        setDraft(null);
        setInputs({});
        setLocation('Upstairs Bar');
        setSearch('');
        setCategory('All');

        Alert.alert(
          'Stocktake completed',
          'Your stocktake has been completed and saved successfully.'
        );
      } else {
        setDraft(updatedDraft);

        Alert.alert(
          'Stocktake saved',
          'Your stock counts have been saved successfully.'
        );
      }

    } catch {
      Alert.alert('Error', 'Unable to save stock counts.');
    } finally {
      setSaving(false);
    }
  }
  // Confirm stocktake completion
  function completeStocktake() {
    if (!draft || saving) return;

    if (!canComplete) {
      Alert.alert(
        'Incomplete stocktake',
        'Please complete all product counts in every location.'
      );
      return;
    }

    Alert.alert(
      'Complete stocktake?',
      'All stock counts will be saved and this stocktake will be closed. You will no longer be able to edit these counts.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Complete',
          onPress: () => {
            void saveCounts(true);
          },
        },
      ]
    );
  }
  // Open the bottle calculator
  function openCalculator(product: StockItem) {
    setRows('');
    setColumns('');
    setCalculatorProduct(product);
  }

  const calculatorTotal =
    (Number(rows) || 0) * (Number(columns) || 0);

  function applyCalculator(addToExisting: boolean) {
    if (!calculatorProduct) return;

    if (
      !rows ||
      !columns ||
      !Number.isInteger(Number(rows)) ||
      !Number.isInteger(Number(columns)) ||
      Number(rows) <= 0 ||
      Number(columns) <= 0
    ) {
      Alert.alert(
        'Invalid quantity',
        'Enter a positive number of rows and columns.'
      );
      return;
    }

    const existing =
      Number(getCount(calculatorProduct.id).bottles) || 0;

    const result = addToExisting
      ? existing + calculatorTotal
      : calculatorTotal;

    updateCount(
      calculatorProduct.id,
      'bottles',
      String(Number(result.toFixed(2)))
    );

    setCalculatorProduct(null);
  }

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color={COLORS.primary}
        />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <ScrollView
          style={{ flex: 1 }}
          automaticallyAdjustKeyboardInsets={true}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
        {/* Page header */}
        <Text style={styles.title}>Stock Count</Text>
        <Text style={styles.subtitle}>
          Count and manage your bar inventory.
        </Text>

        {/* Current stocktake */}
        <View style={styles.hero}>
          <View style={styles.spaceBetween}>
            <Text style={styles.heroTitle}>
              {draft ? 'Current stocktake' : 'Ready to count?'}
            </Text>

            <Ionicons
              name="clipboard-outline"
              size={28}
              color={COLORS.accent}
            />
          </View>

          {draft ? (
            <>
              <Text style={styles.heroSubtitle}>
                Started on{' '}
                {new Date(draft.openingDate).toLocaleDateString(
                  'en-IE'
                )}
              </Text>

              <View style={styles.draftBadge}>
                <Text style={styles.draftText}>
                  In progress
                </Text>
              </View>
              {/* Overall stocktake progress */}
              <View style={{ gap: 10 }}>
                <View style={styles.spaceBetween}>
                  <Text style={styles.heroSubtitle}>
                    Stocktake progress
                  </Text>

                  <Text
                    style={{
                      color: COLORS.white,
                      fontSize: 20,
                      fontWeight: '800',
                    }}
                  >
                    {progressPercentage}%
                  </Text>
                </View>

                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${progressPercentage}%` },
                    ]}
                  />
                </View>

                <Text style={styles.heroSubtitle}>
                  {totalCompletedCounts} of {totalRequiredCounts}
                  {' '}product counts completed
                </Text>
              </View>
            </>
          ) : (
            <TouchableOpacity
              style={styles.primaryButton}
              onPress={startStocktake}
              disabled={saving}
            >
              <Ionicons
                name="add"
                size={24}
                color={COLORS.primary}
              />
              <Text style={styles.buttonText}>
                Start New Stocktake
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {draft && (
          <>
            {/* Location selection */}
            <Text style={styles.sectionTitle}>
              Select location
            </Text>

            {LOCATIONS.map(place => {
              const progress = locationProgress.find(
                item => item.location === place
              );

              const isSelected = location === place;

              return (
                <TouchableOpacity
                  key={place}
                  onPress={() => setLocation(place)}
                  style={[
                    styles.locationButton,
                    isSelected && styles.locationActive,
                  ]}
                >
                  <Ionicons
                    name="location-outline"
                    size={23}
                    color={
                      isSelected
                        ? COLORS.white
                        : COLORS.primary
                    }
                  />

                  <Text
                    style={[
                      styles.locationText,
                      isSelected && styles.activeText,
                    ]}
                  >
                    {place}
                  </Text>

                  <Text
                    style={{
                      color: isSelected
                        ? COLORS.white
                        : COLORS.primary,
                      fontSize: 14,
                      fontWeight: '700',
                    }}
                  >
                    {progress?.counted ?? 0}/{products.length}
                  </Text>

                  {progress?.completed && (
                    <Ionicons
                      name="checkmark-circle"
                      size={23}
                      color={
                        isSelected
                          ? COLORS.white
                          : '#16A34A'
                      }
                    />
                  )}
                </TouchableOpacity>
              );
            })}

            {/* Product search */}
            <View style={styles.searchBox}>
              <Ionicons
                name="search-outline"
                size={23}
                color={COLORS.muted}
              />

              <TextInput
                style={styles.searchInput}
                placeholder="Search products..."
                placeholderTextColor={COLORS.muted}
                value={search}
                onChangeText={setSearch}
              />

              {search !== '' && (
                <TouchableOpacity onPress={() => setSearch('')}>
                  <Ionicons
                    name="close-circle"
                    size={21}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Category filters */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.categories}
            >
              {CATEGORIES.map(item => (
                <TouchableOpacity
                  key={item}
                  onPress={() => setCategory(item)}
                  style={[
                    styles.category,
                    category === item && styles.categoryActive,
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryText,
                      category === item && styles.activeText,
                    ]}
                  >
                    {item}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>

            <View style={styles.spaceBetween}>
              <Text style={styles.sectionTitle}>
                {location}
              </Text>
              <Text style={styles.mutedText}>
                {filteredProducts.length} products
              </Text>
            </View>

            {/* Product count cards */}
            {filteredProducts.map(product => {
              const count = getCount(product.id);

              return (
                <View key={product.id} style={styles.card}>
                  <View style={styles.productHeader}>
                    <View style={styles.imageBox}>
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

                    <View style={styles.productInfo}>
                      <Text style={styles.productName}>
                        {product.name}
                      </Text>
                      <Text style={styles.mutedText}>
                        {product.bottleSize
                          ? `${product.bottleSize} ml · `
                          : ''}
                        {product.caseSize ?? 1} bottles per case
                      </Text>
                    </View>
                  </View>

                  <View style={styles.quantityRow}>
                    <View style={styles.quantityField}>
                      <Text style={styles.fieldLabel}>
                        Cases
                      </Text>

                      <TextInput
                        style={styles.quantityInput}
                        value={count.cases}
                        placeholder="0"
                        placeholderTextColor={COLORS.muted}
                        keyboardType="number-pad"
                        onChangeText={value =>
                          updateCount(product.id, 'cases', value)
                        }
                      />
                    </View>

                    <View style={styles.quantityField}>
                      <Text style={styles.fieldLabel}>
                        Loose bottles
                      </Text>

                      <View style={styles.calculatorInput}>
                        <TextInput
                          style={styles.looseInput}
                          value={count.bottles}
                          placeholder="0"
                          placeholderTextColor={COLORS.muted}
                          keyboardType="decimal-pad"
                          onChangeText={value =>
                            updateCount(
                              product.id,
                              'bottles',
                              value
                            )
                          }
                        />

                        <TouchableOpacity
                          style={styles.calculatorButton}
                          onPress={() => openCalculator(product)}
                        >
                          <Ionicons
                            name="calculator-outline"
                            size={24}
                            color={COLORS.primary}
                          />
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>

                  <View style={styles.totalBox}>
                    <Text style={styles.totalLabel}>
                      Total bottles
                    </Text>

                    <Text style={styles.totalNumber}>
                      {totalBottles(product)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {filteredProducts.length === 0 && (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="cube-outline"
                  size={40}
                  color={COLORS.muted}
                />
                <Text style={styles.sectionTitle}>
                  No products found
                </Text>
                <Text style={styles.mutedText}>
                  Add products or change your search.
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => saveCounts()}
              disabled={saving}
            >
              <Ionicons
                name="save-outline"
                size={24}
                color={COLORS.primary}
              />

              <Text style={styles.buttonText}>
                {saving ? 'Saving...' : 'Save Stock Count'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.completeButton,
                (!canComplete || saving) &&
                  styles.disabledButton,
              ]}
              onPress={completeStocktake}
              disabled={!canComplete || saving}
            >
              <Ionicons
                name={
                  canComplete
                    ? 'checkmark-circle-outline'
                    : 'lock-closed-outline'
                }
                size={24}
                color={
                  canComplete && !saving
                    ? COLORS.white
                    : COLORS.muted
                }
              />

              <Text
                style={[
                  styles.completeButtonText,
                  (!canComplete || saving) && {
                    color: COLORS.muted,
                  },
                ]}
              >
                Complete Stocktake
              </Text>
            </TouchableOpacity>

            {!canComplete && (
              <Text style={styles.completionHint}>
                {products.length === 0
                  ? 'Add products before completing a stocktake.'
                  : `Complete the remaining ${
                      totalRequiredCounts - totalCompletedCounts
                    } product counts to finish.`}
              </Text>
            )}
          </>
        )}
      </ScrollView>

      {/* Calculator modal */}
      <Modal
        visible={calculatorProduct !== null}
        transparent
        animationType="slide"
        onRequestClose={() => setCalculatorProduct(null)}
      >
        <View style={styles.modalOverlay}>
          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={{
              flexGrow: 1,
              justifyContent: 'center',
            }}
            automaticallyAdjustKeyboardInsets={true}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.modalContent}>
            <View style={styles.spaceBetween}>
              <Text style={styles.sectionTitle}>
                Bottle Calculator
              </Text>

              <TouchableOpacity
                onPress={() => setCalculatorProduct(null)}
              >
                <Ionicons
                  name="close"
                  size={28}
                  color={COLORS.primary}
                />
              </TouchableOpacity>
            </View>

            <Text style={styles.mutedText}>
              {calculatorProduct?.name}
            </Text>

            <View style={styles.quantityRow}>
              <View style={styles.quantityField}>
                <Text style={styles.fieldLabel}>Rows</Text>
                <TextInput
                  style={styles.quantityInput}
                  value={rows}
                  onChangeText={value =>
                    setRows(value.replace(/\D/g, ''))
                  }
                  keyboardType="number-pad"
                  placeholder="3"
                />
              </View>

              <View style={styles.quantityField}>
                <Text style={styles.fieldLabel}>Columns</Text>
                <TextInput
                  style={styles.quantityInput}
                  value={columns}
                  onChangeText={value =>
                    setColumns(value.replace(/\D/g, ''))
                  }
                  keyboardType="number-pad"
                  placeholder="4"
                />
              </View>
            </View>

            <View style={styles.calculatorResult}>
              <Text style={styles.mutedText}>
                {rows || '0'} × {columns || '0'}
              </Text>

              <Text style={styles.resultNumber}>
                {calculatorTotal}
              </Text>

              <Text style={styles.mutedText}>
                bottles
              </Text>
            </View>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => applyCalculator(false)}
            >
              <Text style={styles.buttonText}>
                Use Result
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.secondaryButton}
              onPress={() => applyCalculator(true)}
            >
              <Text style={styles.buttonText}>
                Add to Existing Count
              </Text>
            </TouchableOpacity>
          </View>
          </ScrollView>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.background,
  },
  content: {
    padding: 20,
    paddingBottom: 150,
    gap: 16,
  },
  title: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.primary,
  },
  subtitle: {
    fontSize: 15,
    color: COLORS.muted,
    marginTop: -10,
  },
  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },
  heroTitle: {
    color: COLORS.white,
    fontSize: 19,
    fontWeight: '700',
  },
  heroSubtitle: {
    color: COLORS.light,
    fontSize: 14,
  },
  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  draftBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.accent,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
  },
  draftText: {
    color: COLORS.primary,
    fontWeight: '600',
  },
  sectionTitle: {
    color: COLORS.primary,
    fontSize: 18,
    fontWeight: '700',
  },
  locationButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: COLORS.light,
    padding: 16,
    borderRadius: 16,
  },
  locationActive: {
    backgroundColor: COLORS.primary,
  },
  locationText: {
    flex: 1,
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  activeText: {
    color: COLORS.white,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 16,
    paddingHorizontal: 16,
    gap: 12,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 16,
    fontSize: 16,
    color: COLORS.primary,
  },
  categories: {
    gap: 8,
    paddingRight: 10,
  },
  category: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    borderRadius: 30,
    backgroundColor: COLORS.light,
  },
  categoryActive: {
    backgroundColor: COLORS.primary,
  },
  categoryText: {
    fontWeight: '600',
    color: COLORS.primary,
  },
  mutedText: {
    color: COLORS.muted,
    fontSize: 13,
  },
  card: {
    backgroundColor: COLORS.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 16,
  },
  productHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  imageBox: {
    width: 58,
    height: 58,
    borderRadius: 15,
    backgroundColor: COLORS.light,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  productImage: {
    width: 46,
    height: 46,
  },
  productInfo: {
    flex: 1,
    gap: 5,
  },
  productName: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  quantityRow: {
    flexDirection: 'row',
    gap: 12,
  },
  quantityField: {
    flex: 1,
    gap: 8,
  },
  fieldLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.primary,
  },
  quantityInput: {
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    fontSize: 18,
    color: COLORS.primary,
  },
  calculatorInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderColor: COLORS.border,
    borderWidth: 1,
    borderRadius: 12,
    paddingRight: 5,
  },
  looseInput: {
    flex: 1,
    minWidth: 0,
    padding: 14,
    fontSize: 18,
    color: COLORS.primary,
  },
  calculatorButton: {
    backgroundColor: COLORS.light,
    padding: 8,
    borderRadius: 9,
  },
  totalBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.light,
    borderRadius: 12,
    padding: 14,
  },
  totalLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: COLORS.primary,
  },
  totalNumber: {
    fontSize: 23,
    fontWeight: '800',
    color: COLORS.primary,
  },
  primaryButton: {
    backgroundColor: COLORS.accent,
    padding: 17,
    borderRadius: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  secondaryButton: {
    borderWidth: 1,
    borderColor: COLORS.accent,
    borderRadius: 15,
    padding: 17,
    alignItems: 'center',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },
  emptyCard: {
    backgroundColor: COLORS.white,
    padding: 30,
    borderRadius: 20,
    alignItems: 'center',
    gap: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: COLORS.background,
    padding: 24,
    borderRadius: 26,
    gap: 18,
  },
  calculatorResult: {
    backgroundColor: COLORS.light,
    padding: 20,
    borderRadius: 18,
    alignItems: 'center',
    gap: 5,
  },
  resultNumber: {
    fontSize: 40,
    fontWeight: '800',
    color: COLORS.primary,
  },
  progressTrack: {
  height: 8,
  backgroundColor: 'rgba(255,255,255,0.2)',
  borderRadius: 10,
  overflow: 'hidden',
},

progressFill: {
  height: '100%',
  backgroundColor: COLORS.accent,
  borderRadius: 10,
},
completeButton: {
  backgroundColor: COLORS.primary,
  borderRadius: 15,
  padding: 17,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
},

completeButtonText: {
  color: COLORS.white,
  fontSize: 16,
  fontWeight: '700',
},

disabledButton: {
  backgroundColor: COLORS.border,
},

completionHint: {
  color: COLORS.muted,
  fontSize: 13,
  textAlign: 'center',
  lineHeight: 19,
},
});

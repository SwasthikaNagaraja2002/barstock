import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  loadDeliveries,
  loadDeliveryReviews,
  loadItems,
  loadStocktakes,
  saveDeliveryReviews,
} from '../../storage';

import {
  Delivery,
  DeliveryReview,
  StockItem,
  Stocktake,
} from '../../types';

const COLORS = {
  primary: '#19233C',
  accent: '#B5A7E2',
  light: '#EAE5FA',
  background: '#F3F4F9',
  white: '#FFFFFF',
  muted: '#687187',
  border: '#DDE0E8',
  success: '#16A34A',
};

export default function DashboardScreen() {
  const [products, setProducts] = useState<StockItem[]>([]);
  const [stocktakes, setStocktakes] = useState<Stocktake[]>([]);
  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');

  const [expandedProducts, setExpandedProducts] =
   useState<string[]>([]);

  const [deliveryReviews, setDeliveryReviews] =
  useState<DeliveryReview[]>([]);

  const [savingReview, setSavingReview] =
  useState(false);

  // Refresh dashboard data whenever the page opens
  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          setLoading(true);

          const [
            savedProducts,
            savedStocktakes,
            savedDeliveries,
            savedReviews,
          ] = await Promise.all([
            loadItems(),
            loadStocktakes(),
            loadDeliveries(),
            loadDeliveryReviews(),
          ]);

          setProducts(savedProducts);
          setStocktakes(savedStocktakes);
          setDeliveries(savedDeliveries);
          setDeliveryReviews(savedReviews);
        } catch {
          Alert.alert(
            'Error',
            'Unable to load dashboard data.'
          );
        } finally {
          setLoading(false);
        }
      }

      loadData();
    }, [])
  );

  // Sort completed stocktakes from newest to oldest
  const completedStocktakes = stocktakes
    .filter(item => item.status === 'completed')
    .sort(
      (a, b) =>
        new Date(
          b.closingDate ?? b.openingDate
        ).getTime() -
        new Date(
          a.closingDate ?? a.openingDate
        ).getTime()
    );

  // Identify the latest two completed stocktakes
  const closingStocktake =
    completedStocktakes[0] ?? null;

  const openingStocktake =
    completedStocktakes[1] ?? null;

  const hasComparison =
    openingStocktake !== null &&
    closingStocktake !== null;


    // Calculate the total bottles of a product
    // across all locations in a stocktake
    function getProductStock(
      stocktake: Stocktake | null,
      product: StockItem
    ): number {
      if (!stocktake) return 0;

      const total = stocktake.counts
        .filter(count => count.productId === product.id)
        .reduce((sum, count) => {
          const caseSize = product.caseSize ?? 1;

          return (
            sum +
            count.cases * caseSize +
            count.bottles
          );
        }, 0);

      return Number(total.toFixed(2));
    }

    // Check whether a product was counted in a stocktake
    function wasProductCounted(
      stocktake: Stocktake | null,
      productId: string
    ): boolean {
      if (!stocktake) return false;

      return stocktake.counts.some(
        count => count.productId === productId
      );
    }
    // Convert a stocktake timestamp to a local date
    function getLocalDate(value: string): string {
      const date = new Date(value);

      const year = date.getFullYear();
      const month = String(
        date.getMonth() + 1
      ).padStart(2, '0');

      const day = String(
        date.getDate()
      ).padStart(2, '0');

      return `${year}-${month}-${day}`;
    }

    // Reporting period boundaries
    const openingDate = openingStocktake
      ? getLocalDate(
          openingStocktake.closingDate ??
          openingStocktake.openingDate
        )
      : null;

    const closingDate = closingStocktake
      ? getLocalDate(
          closingStocktake.closingDate ??
          closingStocktake.openingDate
        )
      : null;

    // Deliveries confirmed to be within the period
    const periodDeliveries = deliveries.filter(delivery => {
      if (!openingDate || !closingDate) return false;

      return (
        delivery.date > openingDate &&
        delivery.date < closingDate
      );
    });

    // Deliveries requiring manual confirmation
    const boundaryDeliveries = deliveries.filter(delivery => {
      if (!openingDate || !closingDate) return false;

      return (
        delivery.date === openingDate ||
        delivery.date === closingDate
      );
    });

    // Find a valid review for the current period
    function getDeliveryReview(delivery: Delivery) {
      if (!openingStocktake || !closingStocktake) {
        return undefined;
      }

      return deliveryReviews.find(
        review =>
          review.deliveryId === delivery.id &&
          review.openingStocktakeId === openingStocktake.id &&
          review.closingStocktakeId === closingStocktake.id &&
          review.deliveryDate === delivery.date &&
          review.productId === delivery.productId &&
          review.totalBottles === delivery.totalBottles
      );
    }

    // Save or reset a delivery review
    async function reviewDelivery(
      delivery: Delivery,
      decision: 'include' | 'exclude' | null
    ) {
      if (
        !openingStocktake ||
        !closingStocktake ||
        savingReview
      ) {
        return;
      }

      try {
        setSavingReview(true);

        const updatedReviews = deliveryReviews.filter(
          review =>
            !(
              review.deliveryId === delivery.id &&
              review.openingStocktakeId === openingStocktake.id &&
              review.closingStocktakeId === closingStocktake.id
            )
        );

        if (decision !== null) {
          updatedReviews.push({
            deliveryId: delivery.id,
            openingStocktakeId: openingStocktake.id,
            closingStocktakeId: closingStocktake.id,
            decision,
            deliveryDate: delivery.date,
            productId: delivery.productId,
            totalBottles: delivery.totalBottles,
          });
        }

        await saveDeliveryReviews(updatedReviews);
        setDeliveryReviews(updatedReviews);
      } catch {
        Alert.alert(
          'Error',
          'Unable to save delivery confirmation.'
        );
      } finally {
        setSavingReview(false);
      }
    }

  // Calculate confirmed deliveries for each product
    function getProductDeliveries(
      productId: string
    ): number {
      const includedBoundaryDeliveries =
        boundaryDeliveries.filter(
          delivery =>
            getDeliveryReview(delivery)?.decision === 'include'
        );

      const confirmedDeliveries = [
        ...periodDeliveries,
        ...includedBoundaryDeliveries,
      ];

      const total = confirmedDeliveries
        .filter(
          delivery => delivery.productId === productId
        )
        .reduce(
          (sum, delivery) => sum + delivery.totalBottles,
          0
        );

      return Number(total.toFixed(2));
    }

    // Calculate individual product stock movements
    const productBreakdown = products.map(product => {
      const hasOpening = wasProductCounted(
        openingStocktake,
        product.id
      );

      const hasClosing = wasProductCounted(
        closingStocktake,
        product.id
      );

      const opening = hasOpening
        ? getProductStock(openingStocktake, product)
        : null;

      const closing = hasClosing
        ? getProductStock(closingStocktake, product)
        : null;

      const received = getProductDeliveries(product.id);

      const reviewableDeliveries = boundaryDeliveries.filter(
        delivery => delivery.productId === product.id
      );

      const pendingDeliveries = reviewableDeliveries.filter(
        delivery => !getDeliveryReview(delivery)
      );

      const usage =
        hasComparison &&
        opening !== null &&
        closing !== null &&
        pendingDeliveries.length === 0
          ? Number(
              (opening + received - closing).toFixed(2)
            )
          : null;

      return {
        product,
        opening,
        closing,
        received,
        usage,
        pendingDeliveries,
        reviewableDeliveries,
      };
    });

    // Generate categories from the product catalogue
    const categories = [
      'All',
      ...new Set(products.map(product => product.category)),
    ];

    // Filter products by search and category
    const filteredBreakdown = productBreakdown
      .filter(item => {
        const matchesSearch =
          item.product.name
            .toLowerCase()
            .includes(search.toLowerCase()) ||
          (item.product.brand ?? '')
            .toLowerCase()
            .includes(search.toLowerCase());

        const matchesCategory =
          category === 'All' ||
          item.product.category === category;

        return matchesSearch && matchesCategory;
      })
      .sort((a, b) =>
        a.product.name.localeCompare(b.product.name)
      );

    // Expand or collapse a product card
    function toggleProduct(productId: string) {
      setExpandedProducts(previous =>
        previous.includes(productId)
          ? previous.filter(id => id !== productId)
          : [...previous, productId]
      );
    }

  // Format dates for display
  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-IE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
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
    <SafeAreaView
      style={styles.screen}
      edges={['top']}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Page header */}
        <View style={styles.spaceBetween}>
          <View>
            <Text style={styles.title}>
              Dashboard
            </Text>

            <Text style={styles.subtitle}>
              Stock movement overview
            </Text>
          </View>

          <View style={styles.iconBox}>
            <Ionicons
              name="bar-chart-outline"
              size={26}
              color={COLORS.primary}
            />
          </View>
        </View>

        {/* Reporting period */}
        <View style={styles.hero}>
          <View style={styles.spaceBetween}>
            <Text style={styles.heroTitle}>
              Reporting period
            </Text>

            <Ionicons
              name="calendar-outline"
              size={24}
              color={COLORS.accent}
            />
          </View>

          {hasComparison ? (
            <>
              <Text style={styles.periodText}>
                {formatDate(
                  openingStocktake.closingDate ??
                  openingStocktake.openingDate
                )}
                {' – '}
                {formatDate(
                  closingStocktake.closingDate ??
                  closingStocktake.openingDate
                )}
              </Text>

              <Text style={styles.heroSubtitle}>
                Latest completed stocktake period
              </Text>
            </>
          ) : (
            <Text style={styles.heroSubtitle}>
              Complete at least two stocktakes to
              compare stock movements.
            </Text>
          )}
        </View>
        
        {/* Data overview */}
        <Text style={styles.sectionTitle}>
          Inventory overview
        </Text>

        <View style={styles.cardRow}>
          <View style={styles.statCard}>
            <View style={styles.iconBox}>
              <Ionicons
                name="cube-outline"
                size={24}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.statValue}>
              {products.length}
            </Text>

            <Text style={styles.statLabel}>
              Total products
            </Text>
          </View>

          <View style={styles.statCard}>
            <View style={styles.iconBox}>
              <Ionicons
                name="clipboard-outline"
                size={24}
                color={COLORS.primary}
              />
            </View>

            <Text style={styles.statValue}>
              {completedStocktakes.length}
            </Text>

            <Text style={styles.statLabel}>
              Completed stocktakes
            </Text>
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.spaceBetween}>
            <View>
              <Text style={styles.statValue}>
                {deliveries.length}
              </Text>

              <Text style={styles.statLabel}>
                Recorded deliveries
              </Text>
            </View>

            <View style={styles.iconBox}>
              <Ionicons
                name="archive-outline"
                size={26}
                color={COLORS.primary}
              />
            </View>
          </View>
        </View>

        {/* Product breakdown */}
        <Text style={styles.sectionTitle}>
          Product breakdown
        </Text>

        {/* Product search */}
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

          {search.length > 0 && (
            <TouchableOpacity onPress={() => setSearch('')}>
              <Ionicons
                name="close-circle"
                size={20}
                color={COLORS.muted}
              />
            </TouchableOpacity>
          )}
        </View>

        {/* Category filters */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.categoryRow}
        >
          {categories.map(item => (
            <TouchableOpacity
              key={item}
              onPress={() => setCategory(item)}
              style={[
                styles.categoryButton,
                category === item && styles.categoryActive,
              ]}
            >
              <Text
                style={[
                  styles.categoryText,
                  category === item && styles.categoryActiveText,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <Text style={styles.mutedText}>
          {filteredBreakdown.length} products
        </Text>

        {/* Individual product cards */}
        {filteredBreakdown.length > 0 ? (
          filteredBreakdown.map(item => {
            const isExpanded = expandedProducts.includes(
              item.product.id
            );

            return (
              <View
                key={item.product.id}
                style={styles.productCard}
              >
                {/* Product header */}
                <TouchableOpacity
                  style={styles.productHeader}
                  onPress={() => toggleProduct(item.product.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.iconBox}>
                    <Ionicons
                      name={
                        item.product.category === 'Beer'
                          ? 'beer-outline'
                          : 'wine-outline'
                      }
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={{ flex: 1, gap: 4 }}>
                    <Text style={styles.historyTitle}>
                      {item.product.name}
                    </Text>

                    <Text style={styles.mutedText}>
                      {item.product.category}
                    </Text>
                  </View>

                  <View style={{ alignItems: 'flex-end' }}>
                    <Text
                      style={[
                        styles.productValue,
                        item.usage !== null &&
                          item.usage < 0 && {
                            color: '#DC2626',
                          },
                      ]}
                    >
                      {item.usage ?? '—'}
                    </Text>

                    <Text style={styles.smallText}>
                      Stock usage
                    </Text>
                  </View>

                  <Ionicons
                    name={
                      isExpanded
                        ? 'chevron-up-outline'
                        : 'chevron-down-outline'
                    }
                    size={20}
                    color={COLORS.muted}
                  />
                </TouchableOpacity>

                {/* Expanded product details */}
                {isExpanded && (
                  <View style={styles.productDetails}>
                    <View style={styles.detailRow}>
                      <Text style={styles.statLabel}>
                        Opening stock
                      </Text>

                      <Text style={styles.detailValue}>
                        {item.opening !== null
                          ? `${item.opening} bottles`
                          : 'Not recorded'}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.statLabel}>
                        Deliveries
                      </Text>

                      <Text
                        style={[
                          styles.detailValue,
                          { color: COLORS.success },
                        ]}
                      >
                        {hasComparison
                          ? `+${item.received} bottles`
                          : '—'}
                      </Text>
                    </View>

                    <View style={styles.detailRow}>
                      <Text style={styles.statLabel}>
                        Closing stock
                      </Text>

                      <Text style={styles.detailValue}>
                        {item.closing !== null
                          ? `${item.closing} bottles`
                          : 'Not recorded'}
                      </Text>
                    </View>

                    {/* Stock usage result */}
                    <View style={styles.usageCard}>
                      <Text style={styles.usageLabel}>
                        Stock usage
                      </Text>

                      <Text style={styles.usageValue}>
                        {item.usage !== null
                          ? `${item.usage} bottles`
                          : 'Not available'}
                      </Text>
                    </View>

                    {/* Review deliveries on stocktake dates */}
                    {item.reviewableDeliveries.map(delivery => {
                      const review = getDeliveryReview(delivery);

                      return (
                        <View
                          key={delivery.id}
                          style={[
                            styles.reviewCard,
                            review && {
                              backgroundColor: COLORS.background,
                            },
                          ]}
                        >
                          <View style={styles.reviewHeader}>
                            <Ionicons
                              name={
                                review
                                  ? 'checkmark-circle-outline'
                                  : 'alert-circle-outline'
                              }
                              size={22}
                              color={
                                review
                                  ? COLORS.success
                                  : '#92400E'
                              }
                            />

                            <Text style={styles.reviewTitle}>
                              {review
                                ? 'Delivery reviewed'
                                : 'Review delivery'}
                            </Text>
                          </View>

                          <Text style={styles.detailValue}>
                            {delivery.date.split('-').reverse().join('/')}
                            {' · '}
                            {delivery.totalBottles} bottles
                          </Text>

                          <Text style={styles.mutedText}>
                            Was this delivery received between the
                            opening and closing stocktakes?
                          </Text>

                          <TouchableOpacity
                            disabled={savingReview}
                            onPress={() =>
                              reviewDelivery(delivery, 'include')
                            }
                            style={[
                              styles.reviewButton,
                              review?.decision === 'include' &&
                                styles.reviewButtonActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.reviewButtonText,
                                review?.decision === 'include' &&
                                  styles.reviewButtonActiveText,
                              ]}
                            >
                              Include in period
                            </Text>
                          </TouchableOpacity>

                          <TouchableOpacity
                            disabled={savingReview}
                            onPress={() =>
                              reviewDelivery(delivery, 'exclude')
                            }
                            style={[
                              styles.reviewButton,
                              review?.decision === 'exclude' &&
                                styles.reviewButtonActive,
                            ]}
                          >
                            <Text
                              style={[
                                styles.reviewButtonText,
                                review?.decision === 'exclude' &&
                                  styles.reviewButtonActiveText,
                              ]}
                            >
                              Exclude from period
                            </Text>
                          </TouchableOpacity>

                          {review && (
                            <>
                              <Text style={styles.completedText}>
                                {review.decision === 'include'
                                  ? 'Included in this period'
                                  : 'Excluded from this period'}
                              </Text>

                              <TouchableOpacity
                                disabled={savingReview}
                                onPress={() =>
                                  reviewDelivery(delivery, null)
                                }
                              >
                                <Text style={styles.resetReviewText}>
                                  Reset decision
                                </Text>
                              </TouchableOpacity>
                            </>
                          )}
                        </View>
                      );
                    })}

                    {/* Negative usage warning */}
                    {item.usage !== null && item.usage < 0 && (
                      <View style={styles.warningBox}>
                        <Ionicons
                          name="alert-circle-outline"
                          size={22}
                          color="#92400E"
                        />

                        <Text style={styles.warningText}>
                          Closing stock exceeds the available stock.
                          Please review stock counts and deliveries.
                        </Text>
                      </View>
                    )}

                    {item.opening === null &&
                      item.closing !== null &&
                      hasComparison && (
                        <View style={styles.noticeBox}>
                          <Ionicons
                            name="information-circle-outline"
                            size={20}
                            color={COLORS.primary}
                          />

                          <Text style={styles.noticeText}>
                            No opening count recorded for this
                            product in the selected period.
                          </Text>
                        </View>
                      )}
                  </View>
                )}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="search-outline"
              size={32}
              color={COLORS.muted}
            />

            <Text style={styles.historyTitle}>
              No products found
            </Text>

            <Text style={styles.emptyText}>
              Try another search or category.
            </Text>
          </View>
        )}
        {/* Stocktake history */}
        <Text style={styles.sectionTitle}>
          Stocktake history
        </Text>

        {completedStocktakes.length > 0 ? (
          completedStocktakes.map(stocktake => {
            const productCount = new Set(
              stocktake.counts.map(
                count => count.productId
              )
            ).size;

            const locationCount = new Set(
              stocktake.counts.map(
                count => count.location
              )
            ).size;

            return (
              <View
                key={stocktake.id}
                style={styles.historyCard}
              >
                <View style={styles.iconBox}>
                  <Ionicons
                    name="checkmark-circle-outline"
                    size={26}
                    color={COLORS.primary}
                  />
                </View>

                <View style={{ flex: 1, gap: 4 }}>
                  <Text style={styles.historyTitle}>
                    {formatDate(
                      stocktake.closingDate ??
                      stocktake.openingDate
                    )}
                  </Text>

                  <Text style={styles.mutedText}>
                    {productCount} products
                    {' · '}
                    {locationCount} locations
                  </Text>

                  <Text style={styles.completedText}>
                    Completed
                  </Text>
                </View>
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="time-outline"
              size={36}
              color={COLORS.muted}
            />

            <Text style={styles.historyTitle}>
              No completed stocktakes
            </Text>

            <Text style={styles.emptyText}>
              Your stocktake history will appear
              here after your first completed count.
            </Text>
          </View>
        )}
      </ScrollView>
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
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },

  content: {
    padding: 20,
    paddingBottom: 150,
    gap: 16,
  },

  spaceBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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

  iconBox: {
    backgroundColor: COLORS.light,
    padding: 12,
    borderRadius: 14,
    alignSelf: 'flex-start',
  },

  hero: {
    backgroundColor: COLORS.primary,
    borderRadius: 22,
    padding: 20,
    gap: 14,
  },

  heroTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.white,
  },

  periodText: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.white,
  },

  heroSubtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: COLORS.light,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '700',
    color: COLORS.primary,
    marginTop: 4,
  },

  cardRow: {
    flexDirection: 'row',
    gap: 12,
  },

  statCard: {
    flex: 1,
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 10,
  },

  card: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
  },

  statValue: {
    fontSize: 30,
    fontWeight: '800',
    color: COLORS.primary,
  },

  statLabel: {
    fontSize: 13,
    color: COLORS.muted,
  },

  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 16,
    gap: 12,
  },

  historyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.primary,
  },

  mutedText: {
    fontSize: 13,
    color: COLORS.muted,
  },

  completedText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.success,
  },

  emptyCard: {
    backgroundColor: COLORS.white,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: COLORS.border,
    padding: 24,
    alignItems: 'center',
    gap: 12,
  },

  emptyText: {
    fontSize: 13,
    color: COLORS.muted,
    textAlign: 'center',
    lineHeight: 20,
  },
  searchBox: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: COLORS.white,
  borderWidth: 1,
  borderColor: COLORS.border,
  borderRadius: 14,
  paddingHorizontal: 14,
  paddingVertical: 12,
  gap: 10,
},

searchInput: {
  flex: 1,
  fontSize: 15,
  color: COLORS.primary,
  padding: 0,
},

categoryRow: {
  gap: 8,
  paddingVertical: 2,
},

categoryButton: {
  backgroundColor: COLORS.light,
  paddingHorizontal: 16,
  paddingVertical: 10,
  borderRadius: 20,
},

categoryActive: {
  backgroundColor: COLORS.primary,
},

categoryText: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
},

categoryActiveText: {
  color: COLORS.white,
},

productCard: {
  backgroundColor: COLORS.white,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: COLORS.border,
  padding: 14,
  gap: 14,
},

productHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
},

productValue: {
  fontSize: 22,
  fontWeight: '800',
  color: COLORS.primary,
},

smallText: {
  fontSize: 10,
  color: COLORS.muted,
  marginTop: 3,
},

productDetails: {
  borderTopWidth: 1,
  borderTopColor: COLORS.border,
  paddingTop: 14,
  gap: 14,
},

detailRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 10,
},

detailValue: {
  fontSize: 14,
  fontWeight: '600',
  color: COLORS.primary,
},

noticeBox: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: COLORS.light,
  borderRadius: 12,
  padding: 12,
  gap: 8,
},

noticeText: {
  flex: 1,
  fontSize: 12,
  color: COLORS.primary,
  lineHeight: 18,
},
usageCard: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: COLORS.primary,
  borderRadius: 12,
  padding: 14,
  gap: 10,
},

usageLabel: {
  fontSize: 14,
  fontWeight: '600',
  color: COLORS.white,
},

usageValue: {
  fontSize: 17,
  fontWeight: '800',
  color: COLORS.white,
},

warningBox: {
  flexDirection: 'row',
  alignItems: 'center',
  backgroundColor: '#FEF3C7',
  borderRadius: 12,
  padding: 12,
  gap: 10,
},

warningText: {
  flex: 1,
  fontSize: 12,
  color: '#92400E',
  lineHeight: 18,
},
reviewCard: {
  backgroundColor: '#FEF3C7',
  borderRadius: 14,
  padding: 14,
  gap: 12,
},

reviewHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 8,
},

reviewTitle: {
  fontSize: 14,
  fontWeight: '700',
  color: COLORS.primary,
},

reviewButton: {
  borderWidth: 1,
  borderColor: COLORS.accent,
  backgroundColor: COLORS.white,
  borderRadius: 10,
  padding: 12,
  alignItems: 'center',
},

reviewButtonActive: {
  backgroundColor: COLORS.primary,
  borderColor: COLORS.primary,
},

reviewButtonText: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
},

reviewButtonActiveText: {
  color: COLORS.white,
},

resetReviewText: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.muted,
  textAlign: 'center',
  paddingVertical: 5,
},
});
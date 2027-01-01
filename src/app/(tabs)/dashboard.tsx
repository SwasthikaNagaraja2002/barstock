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
import Svg, { Circle } from 'react-native-svg';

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
  StockLocation,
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

  const [chartCategory, setChartCategory] =
  useState('Spirits');

  const [selectedChartProduct, setSelectedChartProduct] =
    useState<string | null>(null);

  const [showOtherProducts, setShowOtherProducts] =
    useState(false);
  const [selectedPeriodId, setSelectedPeriodId] =
    useState<string | null>(null);

  const [showPeriodSelector, setShowPeriodSelector] =
    useState(false);
  
  const [expandedStocktakeId, setExpandedStocktakeId] =
  useState<string | null>(null);

  const [historyLocation, setHistoryLocation] =
    useState<StockLocation | 'All locations'>(
      'All locations'
    );

  const [historySearch, setHistorySearch] =
    useState('');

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

    // Generate available reporting periods
    const reportingPeriods = completedStocktakes
      .slice(0, -1)
      .map((closing, index) => ({
        id: closing.id,
        closing,
        opening: completedStocktakes[index + 1],
        isLatest: index === 0,
      }));

    // Select the requested period or the latest period
    const activePeriod =
      reportingPeriods.find(
        period => period.id === selectedPeriodId
      ) ??
      reportingPeriods[0] ??
      null;

    // Stocktakes used in the selected comparison
    const closingStocktake =
      activePeriod?.closing ??
      completedStocktakes[0] ??
      null;

    const openingStocktake =
      activePeriod?.opening ?? null;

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

    // Check whether a delivery is already included
    // in another reporting period
    function isDeliveryIncludedElsewhere(
      delivery: Delivery
    ): boolean {
      if (!openingStocktake || !closingStocktake) {
        return false;
      }

      return deliveryReviews.some(review =>
        review.deliveryId === delivery.id &&
        review.decision === 'include' &&
        review.deliveryDate === delivery.date &&
        review.productId === delivery.productId &&
        review.totalBottles === delivery.totalBottles &&
        (
          review.openingStocktakeId !==
            openingStocktake.id ||
          review.closingStocktakeId !==
            closingStocktake.id
        )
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

      // Prevent duplicate delivery allocation
      if (
        decision === 'include' &&
        isDeliveryIncludedElsewhere(delivery)
      ) {
        Alert.alert(
          'Delivery already included',
          'This delivery has already been included in another reporting period. Remove its previous confirmation before including it in this period.'
        );

        return;
      }

      try {
        setSavingReview(true);

        const updatedReviews = deliveryReviews.filter(
          review =>
            !(
              review.deliveryId === delivery.id &&
              review.openingStocktakeId ===
                openingStocktake.id &&
              review.closingStocktakeId ===
                closingStocktake.id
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

    // Donut chart configuration
    const DONUT_COLORS = [
      '#19233C',
      '#7864AD',
      '#A392D4',
      '#C7BCEB',
      '#8D9AB5',
    ];

    const chartCategories = [
      ...new Set(products.map(product => product.category)),
    ];

    const activeChartCategory =
      chartCategories.includes(chartCategory)
        ? chartCategory
        : chartCategories[0] ?? '';

    // Products with valid positive usage
    const chartProducts = productBreakdown
      .filter(
        item =>
          item.usage !== null &&
          item.usage > 0 &&
          item.product.category === activeChartCategory
      )
      .sort(
        (a, b) => (b.usage ?? 0) - (a.usage ?? 0)
      );

    // Separate the top five from remaining products
    const topFiveProducts = chartProducts.slice(0, 5);
    const otherProducts = chartProducts.slice(5);

    // Calculate remaining products' usage
    const othersUsage = Number(
      otherProducts
        .reduce(
          (sum, item) => sum + (item.usage ?? 0),
          0
        )
        .toFixed(2)
    );

    // Total consumption for the selected category
    const totalChartUsage = Number(
      chartProducts
        .reduce(
          (sum, item) => sum + (item.usage ?? 0),
          0
        )
        .toFixed(2)
    );

    // Prepare chart data
    const chartData = topFiveProducts.map(
      (item, index) => ({
        id: item.product.id,
        name: item.product.name,
        usage: item.usage ?? 0,
        color: DONUT_COLORS[index],
      })
    );

    // Add Others only when necessary
    if (otherProducts.length > 0) {
      chartData.push({
        id: 'others',
        name: 'Others',
        usage: othersUsage,
        color: '#DDE0E8',
      });
    }

    // Circle dimensions
    const donutSize = 240;
    const donutRadius = 85;
    const donutStroke = 32;
    const circumference = 2 * Math.PI * donutRadius;

    // Generate donut segments
    let accumulatedLength = 0;

    const donutSegments = chartData.map(item => {
      const percentage =
        totalChartUsage > 0
          ? (item.usage / totalChartUsage) * 100
          : 0;

      const segmentLength =
        (percentage / 100) * circumference;

      const segment = {
        ...item,
        percentage,
        length: segmentLength,
        offset: accumulatedLength,
      };

      accumulatedLength += segmentLength;

      return segment;
    });

    const selectedSegment = donutSegments.find(
      item => item.id === selectedChartProduct
    );
    // Expand or collapse a product card
    function toggleProduct(productId: string) {
      setExpandedProducts(previous =>
        previous.includes(productId)
          ? previous.filter(id => id !== productId)
          : [...previous, productId]
      );
    }

    // Available stocktake locations
    const historyLocations: (
      StockLocation | 'All locations'
    )[] = [
      'All locations',
      'Upstairs Bar',
      'Downstairs Bar',
      'Spirit Room',
    ];

    // Expand or collapse a completed stocktake
    function toggleStocktakeDetails(
      stocktakeId: string
    ) {
      setExpandedStocktakeId(previous =>
        previous === stocktakeId
          ? null
          : stocktakeId
      );

      setHistoryLocation('All locations');
      setHistorySearch('');
    }

    // Retrieve historical counts by location
    function getStocktakeDetails(
      stocktake: Stocktake
    ) {
      const locationCounts = stocktake.counts.filter(
        count =>
          historyLocation === 'All locations' ||
          count.location === historyLocation
      );

      const productIds = [
        ...new Set(
          locationCounts.map(count => count.productId)
        ),
      ];

      return productIds
        .map(productId => {
          const product = products.find(
            item => item.id === productId
          );

          const counts = locationCounts.filter(
            count => count.productId === productId
          );

          const cases = counts.reduce(
            (sum, count) => sum + count.cases,
            0
          );

          const bottles = Number(
            counts
              .reduce(
                (sum, count) => sum + count.bottles,
                0
              )
              .toFixed(2)
          );

          const caseSize = product
            ? product.caseSize ?? 1
            : null;

          const totalBottles =
            caseSize !== null
              ? Number(
                  (cases * caseSize + bottles)
                    .toFixed(2)
                )
              : null;

          return {
            id: productId,
            name: product?.name ?? 'Unknown product',
            category: product?.category ?? 'Unknown',
            brand: product?.brand ?? '',
            cases,
            bottles,
            caseSize,
            totalBottles,
          };
        })
        .filter(item => {
          const query = historySearch
            .trim()
            .toLowerCase();

          return (
            item.name.toLowerCase().includes(query) ||
            item.brand.toLowerCase().includes(query) ||
            item.category.toLowerCase().includes(query)
          );
        })
        .sort((a, b) =>
          a.name.localeCompare(b.name)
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

  // Format stocktake date and time
  function formatStocktakeDateTime(
    stocktake: Stocktake
  ): string {
    const date = new Date(
      stocktake.closingDate ?? stocktake.openingDate
    );

    return date.toLocaleString('en-IE', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  // Format the reporting period label
  function formatPeriodLabel(
    opening: Stocktake,
    closing: Stocktake
  ): string {
    const start =
      opening.closingDate ?? opening.openingDate;

    const end =
      closing.closingDate ?? closing.openingDate;

    return `${formatDate(start)} – ${formatDate(end)}`;
  }

  // Change the active reporting period
  function selectReportingPeriod(
    periodId: string | null
  ) {
    setSelectedPeriodId(periodId);
    setShowPeriodSelector(false);
    setSelectedChartProduct(null);
    setShowOtherProducts(false);
    setExpandedProducts([]);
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
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets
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

          {activePeriod ? (
            <>
              {/* Period selector */}
              <TouchableOpacity
                style={styles.periodSelector}
                activeOpacity={0.8}
                disabled={savingReview}
                onPress={() =>
                  setShowPeriodSelector(previous => !previous)
                }
              >
                <View style={{ flex: 1, gap: 5 }}>
                  <Text style={styles.periodSelectorLabel}>
                    Selected period
                  </Text>

                  <Text style={styles.periodSelectorValue}>
                    {formatPeriodLabel(
                      activePeriod.opening,
                      activePeriod.closing
                    )}
                  </Text>
                </View>

                <Ionicons
                  name={
                    showPeriodSelector
                      ? 'chevron-up-outline'
                      : 'chevron-down-outline'
                  }
                  size={20}
                  color={COLORS.primary}
                />
              </TouchableOpacity>

              {/* Available reporting periods */}
              {showPeriodSelector && (
                <View style={styles.periodOptions}>
                  <Text style={styles.periodOptionsTitle}>
                    Select reporting period
                  </Text>

                  {reportingPeriods.map(period => {
                    const isSelected =
                      activePeriod.id === period.id;

                    return (
                      <TouchableOpacity
                        key={period.id}
                        activeOpacity={0.7}
                        disabled={savingReview}
                        onPress={() =>
                          selectReportingPeriod(
                            period.isLatest ? null : period.id
                          )
                        }
                        style={[
                          styles.periodOption,
                          isSelected &&
                            styles.periodOptionActive,
                        ]}
                      >
                        <View style={{ flex: 1, gap: 5 }}>
                          <Text style={styles.periodOptionDate}>
                            {formatPeriodLabel(
                              period.opening,
                              period.closing
                            )}
                          </Text>

                          <Text style={styles.periodOptionTime}>
                            Opening: {
                              formatStocktakeDateTime(
                                period.opening
                              )
                            }
                          </Text>

                          <Text style={styles.periodOptionTime}>
                            Closing: {
                              formatStocktakeDateTime(
                                period.closing
                              )
                            }
                          </Text>

                          {period.isLatest && (
                            <View style={styles.latestBadge}>
                              <Text style={styles.latestBadgeText}>
                                Latest period
                              </Text>
                            </View>
                          )}
                        </View>

                        {isSelected && (
                          <Ionicons
                            name="checkmark-circle"
                            size={22}
                            color={COLORS.primary}
                          />
                        )}
                      </TouchableOpacity>
                    );
                  })}
                </View>
              )}

              {/* Selected period details */}
              <View style={styles.periodDetails}>
                <View style={styles.periodDetailRow}>
                  <Ionicons
                    name="log-in-outline"
                    size={18}
                    color={COLORS.accent}
                  />

                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.periodDetailLabel}>
                      Opening stocktake
                    </Text>

                    <Text style={styles.periodDetailValue}>
                      {formatStocktakeDateTime(
                        activePeriod.opening
                      )}
                    </Text>
                  </View>
                </View>

                <View style={styles.periodDetailRow}>
                  <Ionicons
                    name="log-out-outline"
                    size={18}
                    color={COLORS.accent}
                  />

                  <View style={{ flex: 1, gap: 3 }}>
                    <Text style={styles.periodDetailLabel}>
                      Closing stocktake
                    </Text>

                    <Text style={styles.periodDetailValue}>
                      {formatStocktakeDateTime(
                        activePeriod.closing
                      )}
                    </Text>
                  </View>
                </View>
              </View>

              <Text style={styles.heroSubtitle}>
                {activePeriod.isLatest
                  ? 'Latest completed stocktake period'
                  : 'Historical stocktake period'}
              </Text>

              {/* Return to latest period */}
              {!activePeriod.isLatest && (
                <TouchableOpacity
                  style={styles.latestPeriodButton}
                  disabled={savingReview}
                  onPress={() => selectReportingPeriod(null)}
                >
                  <Ionicons
                    name="refresh-outline"
                    size={17}
                    color={COLORS.primary}
                  />

                  <Text style={styles.latestPeriodButtonText}>
                    Return to latest period
                  </Text>
                </TouchableOpacity>
              )}
            </>
          ) : (
            <View style={{ gap: 8 }}>
              <Text style={styles.heroSubtitle}>
                Complete at least two stocktakes to
                compare stock movements.
              </Text>

              <Text style={styles.heroSubtitle}>
                {completedStocktakes.length} of 2 required
                stocktakes completed.
              </Text>
            </View>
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

        {/* Consumption overview */}
        <Text style={styles.sectionTitle}>
          Consumption overview
        </Text>

        <View style={styles.donutCard}>
          {/* Chart header */}
          <View style={styles.spaceBetween}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={styles.historyTitle}>
                Consumption breakdown
              </Text>

              <Text style={styles.mutedText}>
                Top 5 most used products and others
              </Text>
            </View>

            <View style={styles.iconBox}>
              <Ionicons
                name="pie-chart-outline"
                size={24}
                color={COLORS.primary}
              />
            </View>
          </View>

          {/* Category filters */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.categoryRow}
          >
            {chartCategories.map(item => (
              <TouchableOpacity
                key={item}
                onPress={() => {
                  setChartCategory(item);
                  setSelectedChartProduct(null);
                  setShowOtherProducts(false);
                }}
                style={[
                  styles.categoryButton,
                  activeChartCategory === item &&
                    styles.categoryActive,
                ]}
              >
                <Text
                  style={[
                    styles.categoryText,
                    activeChartCategory === item &&
                      styles.categoryActiveText,
                  ]}
                >
                  {item}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {totalChartUsage > 0 ? (
            <>
              {/* Donut chart */}
              <View style={styles.donutContainer}>
                <Svg
                  width={donutSize}
                  height={donutSize}
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                >
                  {/* Background circle */}
                  <Circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutRadius}
                    stroke={COLORS.background}
                    strokeWidth={donutStroke}
                    fill="none"
                  />

                  {/* Product segments */}
                  {donutSegments.map(segment => {
                    const gap =
                      donutSegments.length > 1
                        ? Math.min(3, segment.length * 0.15)
                        : 0;

                    return (
                      <Circle
                        key={segment.id}
                        cx={donutSize / 2}
                        cy={donutSize / 2}
                        r={donutRadius}
                        fill="none"
                        stroke={segment.color}
                        strokeWidth={donutStroke}
                        strokeDasharray={[
                          segment.length - gap,
                          circumference -
                            segment.length + gap,
                        ]}
                        strokeDashoffset={-segment.offset}
                        rotation={-90}
                        originX={donutSize / 2}
                        originY={donutSize / 2}
                        opacity={
                          !selectedSegment ||
                          selectedSegment.id === segment.id
                            ? 1
                            : 0.2
                        }
                      />
                    );
                  })}
                </Svg>

                {/* Centre label */}
                <View
                  style={styles.donutCenter}
                  pointerEvents="none"
                >
                  <Text
                    style={styles.donutValue}
                    adjustsFontSizeToFit
                    numberOfLines={1}
                  >
                    {selectedSegment
                      ? selectedSegment.usage
                      : totalChartUsage}
                  </Text>

                  <Text
                    style={styles.donutLabel}
                    numberOfLines={2}
                  >
                    {selectedSegment
                      ? selectedSegment.name
                      : 'Bottles used'}
                  </Text>

                  {selectedSegment && (
                    <Text style={styles.donutPercentage}>
                      {selectedSegment.percentage.toFixed(1)}%
                    </Text>
                  )}
                </View>
              </View>

              {/* Legend header */}
              <View style={styles.legendHeader}>
                <View style={styles.legendDot} />

                <Text style={styles.legendProduct}>
                  Product
                </Text>

                <Text style={styles.legendQuantity}>
                  Bottles
                </Text>

                <Text style={styles.legendPercentage}>
                  Share
                </Text>

                <View style={styles.legendChevron} />
              </View>

              {/* Interactive legend */}
              {donutSegments.map(segment => (
                <View key={segment.id}>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => {
                      setSelectedChartProduct(previous =>
                        previous === segment.id
                          ? null
                          : segment.id
                      );

                      if (segment.id === 'others') {
                        setShowOtherProducts(previous => !previous);
                      } else {
                        setShowOtherProducts(false);
                      }
                    }}
                    style={[
                      styles.legendRow,
                      selectedSegment?.id === segment.id &&
                        styles.legendRowActive,
                    ]}
                  >
                    {/* Product colour */}
                    <View
                      style={[
                        styles.legendDot,
                        { backgroundColor: segment.color },
                      ]}
                    />

                    {/* Product name */}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.legendProduct}>
                        {segment.name}
                      </Text>

                      {segment.id === 'others' && (
                        <Text style={styles.smallText}>
                          {otherProducts.length} additional products
                        </Text>
                      )}
                    </View>

                    {/* Quantity */}
                    <Text style={styles.legendQuantity}>
                      {segment.usage}
                    </Text>

                    {/* Percentage */}
                    <Text style={styles.legendPercentage}>
                      {segment.percentage.toFixed(1)}%
                    </Text>

                    {/* Expand Others button */}
                    <View style={styles.legendChevron}>
                      {segment.id === 'others' && (
                        <Ionicons
                          name={
                            showOtherProducts
                              ? 'chevron-up-outline'
                              : 'chevron-down-outline'
                          }
                          size={16}
                          color={COLORS.muted}
                        />
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Expanded Others details */}
                  {segment.id === 'others' &&
                    showOtherProducts && (
                      <View style={styles.othersContainer}>
                        <Text style={styles.othersTitle}>
                          Additional products
                        </Text>

                        {otherProducts.map(item => (
                          <View
                            key={item.product.id}
                            style={styles.otherProductRow}
                          >
                            <Text style={styles.otherProductName}>
                              {item.product.name}
                            </Text>

                            <Text style={styles.otherProductValue}>
                              {item.usage} bottles
                            </Text>
                          </View>
                        ))}
                      </View>
                    )}
                </View>
              ))}

              {/* Chart information */}
              <Text style={styles.smallText}>
                Tap a product to highlight its consumption.
              </Text>

              <Text style={styles.smallText}>
                Includes products with positive, calculated
                stock usage only.
              </Text>
            </>
          ) : (
            <View style={styles.donutEmpty}>
              <Ionicons
                name="pie-chart-outline"
                size={42}
                color={COLORS.muted}
              />

              <Text style={styles.historyTitle}>
                No consumption data available
              </Text>

              <Text style={styles.emptyText}>
                No positive stock usage is available for
                this category in the selected period.
              </Text>
            </View>
          )}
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
                          
                          {isDeliveryIncludedElsewhere(delivery) && (
                            <View style={styles.noticeBox}>
                              <Ionicons
                                name="information-circle-outline"
                                size={20}
                                color={COLORS.primary}
                              />

                              <Text style={styles.noticeText}>
                                This delivery is already included in another
                                reporting period. Select Exclude from period
                                to complete this review.
                              </Text>
                            </View>
                          )}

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
            const isExpanded =
              expandedStocktakeId === stocktake.id;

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

            const details = isExpanded
              ? getStocktakeDetails(stocktake)
              : [];

            return (
              <View
                key={stocktake.id}
                style={styles.historyExpandableCard}
              >
                {/* Stocktake header */}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() =>
                    toggleStocktakeDetails(stocktake.id)
                  }
                  style={styles.historyExpandableHeader}
                >
                  <View style={styles.iconBox}>
                    <Ionicons
                      name="clipboard-outline"
                      size={24}
                      color={COLORS.primary}
                    />
                  </View>

                  <View style={{ flex: 1, gap: 5 }}>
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

                  <Ionicons
                    name={
                      isExpanded
                        ? 'chevron-up-outline'
                        : 'chevron-down-outline'
                    }
                    size={20}
                    color={COLORS.primary}
                  />
                </TouchableOpacity>

                {/* Expanded stocktake details */}
                {isExpanded && (
                  <View style={styles.historyDetails}>
                    <Text style={styles.historyTitle}>
                      Stocktake details
                    </Text>

                    <Text style={styles.mutedText}>
                      Completed on{' '}
                      {formatStocktakeDateTime(stocktake)}
                    </Text>

                    {/* Location filters */}
                    <ScrollView
                      horizontal
                      showsHorizontalScrollIndicator={false}
                      contentContainerStyle={
                        styles.categoryRow
                      }
                    >
                      {historyLocations.map(location => (
                        <TouchableOpacity
                          key={location}
                          activeOpacity={0.7}
                          onPress={() =>
                            setHistoryLocation(location)
                          }
                          style={[
                            styles.categoryButton,
                            historyLocation === location &&
                              styles.categoryActive,
                          ]}
                        >
                          <Text
                            style={[
                              styles.categoryText,
                              historyLocation === location &&
                                styles.categoryActiveText,
                            ]}
                          >
                            {location}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>

                    {/* Search historical products */}
                    <View style={styles.searchBox}>
                      <Ionicons
                        name="search-outline"
                        size={20}
                        color={COLORS.muted}
                      />

                      <TextInput
                        style={styles.searchInput}
                        placeholder="Search counted products"
                        placeholderTextColor={COLORS.muted}
                        value={historySearch}
                        onChangeText={setHistorySearch}
                        autoCorrect={false}
                      />

                      {historySearch.length > 0 && (
                        <TouchableOpacity
                          onPress={() =>
                            setHistorySearch('')
                          }
                        >
                          <Ionicons
                            name="close-circle-outline"
                            size={20}
                            color={COLORS.muted}
                          />
                        </TouchableOpacity>
                      )}
                    </View>

                    <Text style={styles.mutedText}>
                      {details.length} products
                      {' · '}
                      {historyLocation}
                    </Text>

                    {/* Historical product counts */}
                    {details.length > 0 ? (
                      details.map(item => (
                        <View
                          key={item.id}
                          style={styles.historyProductCard}
                        >
                          {/* Product information */}
                          <View
                            style={styles.historyProductHeader}
                          >
                            <View style={{ flex: 1, gap: 4 }}>
                              <Text
                                style={styles.historyProductName}
                              >
                                {item.name}
                              </Text>

                              <Text style={styles.smallText}>
                                {item.category}
                              </Text>
                            </View>

                            <View
                              style={{ alignItems: 'flex-end' }}
                            >
                              <Text
                                style={styles.historyProductTotal}
                              >
                                {item.totalBottles ?? '—'}
                              </Text>

                              <Text style={styles.smallText}>
                                Total bottles
                              </Text>
                            </View>
                          </View>

                          {/* Count breakdown */}
                          <View
                            style={styles.historyCountRow}
                          >
                            <View
                              style={styles.historyCountColumn}
                            >
                              <Text
                                style={styles.historyCountLabel}
                              >
                                Cases
                              </Text>

                              <Text
                                style={styles.historyCountValue}
                              >
                                {item.cases}
                              </Text>
                            </View>

                            <View
                              style={styles.historyCountColumn}
                            >
                              <Text
                                style={styles.historyCountLabel}
                              >
                                Loose bottles
                              </Text>

                              <Text
                                style={styles.historyCountValue}
                              >
                                {item.bottles}
                              </Text>
                            </View>

                            <View
                              style={styles.historyCountColumn}
                            >
                              <Text
                                style={styles.historyCountLabel}
                              >
                                Case size
                              </Text>

                              <Text
                                style={styles.historyCountValue}
                              >
                                {item.caseSize ?? '—'}
                              </Text>
                            </View>
                          </View>
                        </View>
                      ))
                    ) : (
                      <View style={styles.historyEmpty}>
                        <Ionicons
                          name="search-outline"
                          size={30}
                          color={COLORS.muted}
                        />

                        <Text style={styles.emptyText}>
                          No counted products found.
                        </Text>
                      </View>
                    )}

                    {/* Read-only information */}
                    <View style={styles.noticeBox}>
                      <Ionicons
                        name="lock-closed-outline"
                        size={18}
                        color={COLORS.primary}
                      />

                      <Text style={styles.noticeText}>
                        Completed stocktakes are read-only
                        to preserve historical stock records.
                      </Text>
                    </View>
                  </View>
                )}
              </View>
            );
          })
        ) : (
          <View style={styles.emptyCard}>
            <Ionicons
              name="clipboard-outline"
              size={40}
              color={COLORS.muted}
            />

            <Text style={styles.historyTitle}>
              No completed stocktakes
            </Text>

            <Text style={styles.emptyText}>
              Complete a stocktake to view its history.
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
  paddingVertical: 4,
  paddingHorizontal: 0,
  minHeight: 28,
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
// Donut chart styles
donutCard: {
  backgroundColor: COLORS.white,
  borderRadius: 22,
  borderWidth: 1,
  borderColor: COLORS.border,
  padding: 16,
  gap: 14,
},

donutContainer: {
  alignItems: 'center',
  justifyContent: 'center',
  alignSelf: 'center',
  width: 240,
  height: 240,
},

donutCenter: {
  position: 'absolute',
  width: 125,
  alignItems: 'center',
  justifyContent: 'center',
  gap: 4,
},

donutValue: {
  fontSize: 34,
  fontWeight: '800',
  color: COLORS.primary,
  textAlign: 'center',
  width: '100%',
},

donutLabel: {
  fontSize: 12,
  color: COLORS.muted,
  textAlign: 'center',
},

donutPercentage: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
},

// Chart legend
legendHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 10,
  paddingBottom: 10,
  borderBottomWidth: 1,
  borderBottomColor: COLORS.border,
  gap: 8,
},

legendRow: {
  flexDirection: 'row',
  alignItems: 'center',
  paddingHorizontal: 10,
  paddingVertical: 10,
  borderRadius: 10,
  gap: 8,
},

legendRowActive: {
  backgroundColor: COLORS.light,
},

legendDot: {
  width: 14,
  height: 14,
  borderRadius: 4,
},

legendProduct: {
  flex: 1,
  fontSize: 13,
  fontWeight: '500',
  color: COLORS.primary,
},

legendQuantity: {
  width: 52,
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
  textAlign: 'right',
},

legendPercentage: {
  width: 48,
  fontSize: 12,
  color: COLORS.muted,
  textAlign: 'right',
},

legendChevron: {
  width: 16,
  alignItems: 'center',
  justifyContent: 'center',
},

// Expanded Others section
othersContainer: {
  backgroundColor: COLORS.background,
  borderRadius: 12,
  padding: 14,
  marginTop: 6,
  gap: 12,
},

othersTitle: {
  fontSize: 13,
  fontWeight: '700',
  color: COLORS.primary,
  marginBottom: 2,
},

otherProductRow: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
},

otherProductName: {
  flex: 1,
  fontSize: 13,
  color: COLORS.primary,
},

otherProductValue: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
},

// Empty chart
donutEmpty: {
  alignItems: 'center',
  paddingVertical: 24,
  gap: 12,
},
// Reporting period selector
periodSelector: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  backgroundColor: COLORS.white,
  borderRadius: 14,
  padding: 14,
  gap: 12,
},

periodSelectorLabel: {
  fontSize: 11,
  color: COLORS.muted,
  fontWeight: '500',
},

periodSelectorValue: {
  fontSize: 15,
  fontWeight: '700',
  color: COLORS.primary,
},

periodOptions: {
  backgroundColor: COLORS.white,
  borderRadius: 14,
  padding: 10,
  gap: 8,
},

periodOptionsTitle: {
  fontSize: 12,
  fontWeight: '600',
  color: COLORS.muted,
  paddingHorizontal: 8,
  paddingVertical: 6,
},

periodOption: {
  flexDirection: 'row',
  alignItems: 'center',
  padding: 12,
  borderRadius: 10,
  gap: 10,
},

periodOptionActive: {
  backgroundColor: COLORS.light,
},

periodOptionDate: {
  fontSize: 13,
  fontWeight: '700',
  color: COLORS.primary,
},

periodOptionTime: {
  fontSize: 11,
  color: COLORS.muted,
},

latestBadge: {
  alignSelf: 'flex-start',
  backgroundColor: COLORS.primary,
  borderRadius: 8,
  paddingHorizontal: 8,
  paddingVertical: 4,
  marginTop: 4,
},

latestBadgeText: {
  fontSize: 10,
  fontWeight: '600',
  color: COLORS.white,
},

// Selected period information
periodDetails: {
  gap: 14,
  paddingVertical: 4,
},

periodDetailRow: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 10,
},

periodDetailLabel: {
  fontSize: 11,
  color: COLORS.accent,
},

periodDetailValue: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.white,
},

// Return to latest period
latestPeriodButton: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'center',
  backgroundColor: COLORS.accent,
  padding: 12,
  borderRadius: 12,
  gap: 8,
},

latestPeriodButtonText: {
  fontSize: 13,
  fontWeight: '600',
  color: COLORS.primary,
},
// Expandable stocktake history
historyExpandableCard: {
  backgroundColor: COLORS.white,
  borderRadius: 18,
  borderWidth: 1,
  borderColor: COLORS.border,
  padding: 14,
},

historyExpandableHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: 12,
},

historyDetails: {
  borderTopWidth: 1,
  borderTopColor: COLORS.border,
  marginTop: 16,
  paddingTop: 16,
  gap: 14,
},

// Historical product cards
historyProductCard: {
  backgroundColor: COLORS.background,
  borderRadius: 14,
  padding: 14,
  gap: 14,
},

historyProductHeader: {
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: 12,
},

historyProductName: {
  fontSize: 14,
  fontWeight: '700',
  color: COLORS.primary,
},

historyProductTotal: {
  fontSize: 22,
  fontWeight: '800',
  color: COLORS.primary,
},

// Count breakdown
historyCountRow: {
  flexDirection: 'row',
  borderTopWidth: 1,
  borderTopColor: COLORS.border,
  paddingTop: 12,
  gap: 8,
},

historyCountColumn: {
  flex: 1,
  gap: 5,
},

historyCountLabel: {
  fontSize: 11,
  color: COLORS.muted,
},

historyCountValue: {
  fontSize: 16,
  fontWeight: '600',
  color: COLORS.primary,
},

historyEmpty: {
  alignItems: 'center',
  paddingVertical: 20,
  gap: 10,
},
});
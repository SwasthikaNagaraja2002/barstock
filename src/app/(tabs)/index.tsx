import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from 'heroui-native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  loadItems,
  loadStocktakes,
  saveStocktakes,
} from '../../storage';
import { StockItem, StockLocation, Stocktake } from '../../types';

const LOCATIONS: StockLocation[] = [
  'Upstairs Bar',
  'Downstairs Bar',
  'Spirit Room',
];

export default function HomeScreen() {
  const router = useRouter();

  const [products, setProducts] = useState<StockItem[]>([]);
  const [stocktakes, setStocktakes] = useState<Stocktake[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  // Refresh data whenever the Home page is opened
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
        } catch {
          Alert.alert(
            'Error',
            'Unable to load stocktake information.'
          );
        } finally {
          setLoading(false);
        }
      }

      loadData();
    }, [])
  );

  // Find the active stocktake
  const activeDraft = stocktakes.find(
    item => item.status === 'draft'
  );

 // Calculate saved progress for each location
const locationProgress = LOCATIONS.map(location => {
  const counted = products.filter(product =>
    activeDraft?.counts.some(
      count =>
        count.productId === product.id &&
        count.location === location &&
        Number.isSafeInteger(count.cases) &&
        count.cases >= 0 &&
        Number.isFinite(count.bottles) &&
        count.bottles >= 0
    )
  ).length;

  return {
    location,
    counted,
    total: products.length,
    completed:
      products.length > 0 &&
      counted === products.length,
  };
});

// Count fully completed locations
const countedLocations = locationProgress.filter(
  item => item.completed
).length;

// Calculate overall progress
const totalRequiredCounts =
  products.length * LOCATIONS.length;

const totalCompletedCounts = locationProgress.reduce(
  (sum, item) => sum + item.counted,
  0
);

const progress =
  totalRequiredCounts > 0
    ? Math.round(
        (totalCompletedCounts / totalRequiredCounts) * 100
      )
    : 0;

  // Get the two most recent completed stocktakes
  const recentStocktakes = stocktakes
    .filter(item => item.status === 'completed')
    .sort(
      (a, b) =>
        new Date(b.closingDate ?? b.openingDate).getTime() -
        new Date(a.closingDate ?? a.openingDate).getTime()
    )
    .slice(0, 2);

  // Format dates for display
  function formatDate(date: string) {
    return new Date(date).toLocaleDateString('en-IE', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    });
  }

  // Start a new stocktake
  async function startNewStocktake() {
    if (creating) return;

    try {
      setCreating(true);

      const savedStocktakes = await loadStocktakes();

      const existingDraft = savedStocktakes.find(
        item => item.status === 'draft'
      );

      // Prevent duplicate drafts
      if (existingDraft) {
        router.push('/(tabs)/stock-count');
        return;
      }

      if (products.length === 0) {
        Alert.alert(
          'No products',
          'Add products to your catalogue before starting a stocktake.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Add Products',
              onPress: () => router.push('/(tabs)/catalogue'),
            },
          ]
        );
        return;
      }

      const newStocktake: Stocktake = {
        id: Date.now().toString(),
        openingDate: new Date().toISOString(),
        status: 'draft',
        counts: [],
      };

      const updatedStocktakes = [
        ...savedStocktakes,
        newStocktake,
      ];

      await saveStocktakes(updatedStocktakes);

      setStocktakes(updatedStocktakes);

      router.push('/(tabs)/stock-count');
    } catch {
      Alert.alert(
        'Error',
        'Unable to create a new stocktake.'
      );
    } finally {
      setCreating(false);
    }
  }

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-stock-background">
        <ActivityIndicator size="large" color="#19233C" />
      </View>
    );
  }

  return (
    <SafeAreaView
      edges={['top']}
      className="flex-1 bg-stock-background"
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 150,
          gap: 20,
        }}
      >
        {/* Page Header */}
        <View className="flex-row items-center justify-between">
          <View>
            <Text className="text-3xl font-bold text-stock-primary">
              StockSmart
            </Text>

            <Text className="text-xs text-stock-muted mt-1">
              BAR INVENTORY
            </Text>
          </View>

          <View className="bg-stock-secondary rounded-2xl p-3">
            <Ionicons
              name="wine-outline"
              size={26}
              color="#19233C"
            />
          </View>
        </View>

        {/* Welcome Section */}
        <View>
          <Text className="text-xl font-semibold text-stock-primary">
            {activeDraft
              ? 'Ready to continue?'
              : 'Ready for a fresh count?'}
          </Text>

          <Text className="text-sm text-stock-muted mt-1">
            {activeDraft
              ? 'Pick up where you left off.'
              : "Let's organize your stock."}
          </Text>
        </View>

        {/* Start Stocktake Card */}
        <View className="bg-stock-primary rounded-2xl p-4 gap-4">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-white">
              Know what's on hand.
            </Text>

            <Ionicons
              name="clipboard-outline"
              size={24}
              color="#B8A9E8"
            />
          </View>

          <Button
            className="bg-stock-accent rounded-xl"
            onPress={startNewStocktake}
            isDisabled={creating}
          >
            <Ionicons
              name={activeDraft ? 'arrow-forward-outline' : 'add'}
              size={20}
              color="#19233C"
            />

            <Button.Label className="text-stock-primary font-semibold">
              {creating
                ? 'Starting...'
                : activeDraft
                  ? 'Resume Stocktake'
                  : 'Start New Stocktake'}
            </Button.Label>
          </Button>
        </View>

        {/* Statistics Cards */}
        <View className="flex-row gap-3">

          {/* Total Products */}
          <TouchableOpacity
            className="flex-1 bg-white rounded-2xl p-4 border border-gray-200"
            onPress={() => router.push('/(tabs)/catalogue')}
          >
            <View className="flex-row items-center justify-between">
              <Text className="text-3xl font-bold text-stock-primary">
                {products.length}
              </Text>

              <View className="bg-stock-secondary rounded-xl p-2">
                <Ionicons
                  name="cube-outline"
                  size={24}
                  color="#19233C"
                />
              </View>
            </View>

            <Text className="text-sm text-stock-muted mt-3">
              Total products
            </Text>
          </TouchableOpacity>

          {/* Total Locations */}
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-200">
            <View className="flex-row items-center justify-between">
              <Text className="text-3xl font-bold text-stock-primary">
                {LOCATIONS.length}
              </Text>

              <View className="bg-stock-secondary rounded-xl p-2">
                <Ionicons
                  name="location-outline"
                  size={24}
                  color="#19233C"
                />
              </View>
            </View>

            <Text className="text-sm text-stock-muted mt-3">
              Locations
            </Text>
          </View>
        </View>

         {/* Deliveries Card */}
          <View className="bg-white rounded-2xl p-4 gap-3 border border-gray-200">

            <View className="flex-row items-center gap-3">

              <View className="bg-stock-secondary rounded-xl p-3">
                <Ionicons
                  name="cube-outline"
                  size={24}
                  color="#19233C"
                />
              </View>

              <View className="flex-1">
                <Text className="text-base font-semibold text-stock-primary">
                  Deliveries
                </Text>

                <Text className="text-xs text-stock-muted mt-1">
                  Record stock received from suppliers.
                </Text>
              </View>

            </View>

            <Button
              className="bg-stock-secondary rounded-xl"
              onPress={() => router.push('../deliveries')}
            >
              <Ionicons
                name="add-circle-outline"
                size={20}
                color="#19233C"
              />

              <Button.Label className="text-stock-primary font-semibold">
                Record Delivery
              </Button.Label>
            </Button>

          </View>


          {/* Current Stocktake Card */}
          {activeDraft ? (
            <View className="bg-white rounded-2xl p-4 gap-3 border border-gray-200">

              {/* Card header */}
              <View className="flex-row items-center justify-between">
                <Text className="text-base font-semibold text-stock-primary">
                  Current stocktake
                </Text>

                <View className="bg-stock-secondary rounded-full px-3 py-1">
                  <Text className="text-xs font-medium text-stock-primary">
                    Draft
                  </Text>
                </View>
              </View>

              <Text className="text-xs text-stock-muted">
                Started {formatDate(activeDraft.openingDate)}
              </Text>

              {/* Overall progress */}
              <View className="flex-row items-center justify-between">
                <Text className="text-sm text-stock-muted">
                  Stocktake progress
                </Text>

                <Text className="text-xl font-bold text-stock-primary">
                  {progress}%
                </Text>
              </View>

              <Text className="text-xs text-stock-muted">
                {totalCompletedCounts} of {totalRequiredCounts} product counts saved
              </Text>

              {/* Progress bar */}
              <View className="h-2 bg-stock-secondary rounded-full overflow-hidden">
                <View
                  className="h-full bg-stock-primary rounded-full"
                  style={{ width: `${progress}%` }}
                />
              </View>

              {/* Location progress */}
              <View style={{ gap: 8, marginTop: 4 }}>
                {locationProgress.map(item => (
                  <View
                    key={item.location}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      backgroundColor: '#F3F4F9',
                      borderRadius: 12,
                      padding: 12,
                      gap: 10,
                    }}
                  >
                    <Ionicons
                      name={
                        item.completed
                          ? 'checkmark-circle'
                          : 'location-outline'
                      }
                      size={22}
                      color={
                        item.completed
                          ? '#16A34A'
                          : '#19233C'
                      }
                    />

                    <Text
                      style={{
                        flex: 1,
                        fontSize: 14,
                        fontWeight: '500',
                        color: '#19233C',
                      }}
                    >
                      {item.location}
                    </Text>

                    <Text
                      style={{
                        color: item.completed
                          ? '#16A34A'
                          : '#687187',
                        fontSize: 13,
                        fontWeight: '600',
                      }}
                    >
                      {item.counted}/{item.total}
                    </Text>
                  </View>
                ))}
              </View>

              <Text className="text-xs text-stock-muted">
                {countedLocations} of {LOCATIONS.length} locations completed
              </Text>

              {/* Continue button */}
              <Button
                className="bg-stock-secondary rounded-xl"
                onPress={() => router.push('/(tabs)/stock-count')}
              >
                <Ionicons
                  name="arrow-forward-outline"
                  size={20}
                  color="#19233C"
                />

                <Button.Label className="text-stock-primary font-semibold">
                  Continue Draft
                </Button.Label>
              </Button>

            </View>
          ) : (
            <View className="bg-white rounded-2xl p-4 gap-3 border border-gray-200">
              <View className="flex-row items-center gap-3">

                <View className="bg-stock-secondary rounded-xl p-3">
                  <Ionicons
                    name="clipboard-outline"
                    size={24}
                    color="#19233C"
                  />
                </View>

                <View className="flex-1">
                  <Text className="text-base font-semibold text-stock-primary">
                    No active stocktake
                  </Text>

                  <Text className="text-sm text-stock-muted mt-1">
                    Start a new stocktake when you're ready.
                  </Text>
                </View>

              </View>
            </View>
          )}
        {/* Recent Stocktakes */}
        <View className="gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-semibold text-stock-primary">
              Recent stocktakes
            </Text>

            <TouchableOpacity
              onPress={() => router.push('/(tabs)/dashboard')}
            >
              <Text className="text-sm font-medium text-stock-muted">
                View all
              </Text>
            </TouchableOpacity>
          </View>

          {recentStocktakes.length > 0 ? (
            <View className="bg-white rounded-2xl p-4 border border-gray-200 gap-4">
              {recentStocktakes.map(stocktake => {
                const productCount = new Set(
                  stocktake.counts.map(count => count.productId)
                ).size;

                const locationCount = new Set(
                  stocktake.counts.map(count => count.location)
                ).size;

                return (
                  <TouchableOpacity
                    key={stocktake.id}
                    className="flex-row items-center gap-3"
                    onPress={() =>
                      router.push('/(tabs)/dashboard')
                    }
                  >
                    <View className="bg-stock-secondary rounded-xl p-3">
                      <Ionicons
                        name="checkmark-circle-outline"
                        size={24}
                        color="#19233C"
                      />
                    </View>

                    <View className="flex-1">
                      <Text className="font-semibold text-stock-primary">
                        {formatDate(
                          stocktake.closingDate ??
                          stocktake.openingDate
                        )}
                      </Text>

                      <Text
                        style={{
                          color: '#16A34A',
                          fontSize: 12,
                          fontWeight: '600',
                          marginTop: 4,
                        }}
                      >
                        Completed
                      </Text>
                    </View>

                    <Ionicons
                      name="chevron-forward-outline"
                      size={20}
                      color="#687187"
                    />
                  </TouchableOpacity>
                );
              })}
            </View>
          ) : (
            <View className="bg-white rounded-2xl p-6 border border-gray-200 items-center gap-3">
              <View className="bg-stock-secondary rounded-2xl p-4">
                <Ionicons
                  name="time-outline"
                  size={32}
                  color="#19233C"
                />
              </View>

              <Text className="text-base font-semibold text-stock-primary">
                No completed stocktakes
              </Text>

              <Text className="text-sm text-stock-muted text-center">
                Your stocktake history will appear here once you complete your first count.
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

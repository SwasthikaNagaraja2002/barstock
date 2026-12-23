import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { Button } from 'heroui-native';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  loadDeliveries,
  loadItems,
  saveDeliveries,
} from '../storage';
import { Delivery, StockItem } from '../types';

function getToday() {
  const now = new Date();

  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export default function DeliveriesScreen() {
  const router = useRouter();

  const [products, setProducts] = useState<StockItem[]>([]);
  const [selectedProduct, setSelectedProduct] =
    useState<StockItem | null>(null);

  const [search, setSearch] = useState('');
  const [showProducts, setShowProducts] = useState(false);

  const [date, setDate] = useState(getToday());
  const [cases, setCases] = useState('');
  const [bottles, setBottles] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deliveries, setDeliveries] = useState<Delivery[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Load products from the catalogue
  useFocusEffect(
    useCallback(() => {
      async function loadData() {
        try {
          setLoading(true);

          const [savedProducts, savedDeliveries] = await Promise.all([
            loadItems(),
            loadDeliveries(),
        ]);
setProducts(savedProducts);
setDeliveries(savedDeliveries);
        } catch {
          Alert.alert('Error', 'Unable to load products.');
        } finally {
          setLoading(false);
        }
      }

      loadData();
    }, [])
  );

  // Filter products using name or brand
  const filteredProducts = products.filter(product =>
    `${product.name} ${product.brand ?? ''}`
      .toLowerCase()
      .includes(search.toLowerCase())
  );

  // Calculate the total quantity received
  const caseSize = selectedProduct?.caseSize ?? 0;

  const totalBottles =
    (Number(cases) || 0) * caseSize +
    (Number(bottles) || 0);

  // Only allow whole numbers for deliveries
  function updateQuantity(
    value: string,
    setter: (value: string) => void
  ) {
    if (/^\d*$/.test(value)) {
      setter(value);
    }
  }

  // Save the delivery
  async function saveDelivery() {
    if (saving) return;

    if (!selectedProduct) {
      Alert.alert(
        'Select a product',
        'Please select the product received.'
      );
      return;
    }

    const receivedCases = Number(cases);
    const receivedBottles = Number(bottles);

    if (
      !Number.isSafeInteger(receivedCases) ||
      !Number.isSafeInteger(receivedBottles) ||
      receivedCases < 0 ||
      receivedBottles < 0
    ) {
      Alert.alert(
        'Invalid quantity',
        'Please enter valid whole numbers.'
      );
      return;
    }

    if (
      receivedCases > 0 &&
      (!Number.isSafeInteger(caseSize) || caseSize <= 0)
    ) {
      Alert.alert(
        'Missing case size',
        'Please update the case size in the product catalogue.'
      );
      return;
    }

    if (totalBottles <= 0) {
      Alert.alert(
        'Invalid quantity',
        'Please enter at least one case or bottle.'
      );
      return;
    }

    // Validate the delivery date
    const parsedDate = new Date(`${date}T12:00:00`);

    if (
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      Number.isNaN(parsedDate.getTime()) ||
      parsedDate.getFullYear() !== Number(date.slice(0, 4)) ||
      parsedDate.getMonth() + 1 !== Number(date.slice(5, 7)) ||
      parsedDate.getDate() !== Number(date.slice(8, 10)) ||
      date > getToday()
    ) {
      Alert.alert(
        'Invalid date',
        'Enter a valid delivery date using YYYY-MM-DD.'
      );
      return;
    }

    try {
      setSaving(true);

      const existingDeliveries = await loadDeliveries();

      const newDelivery: Delivery = {
        id: editingId ?? Date.now().toString(),
        productId: selectedProduct.id,
        date,
        cases: receivedCases,
        bottles: receivedBottles,
        totalBottles,
       };

       const updatedDeliveries = editingId
         ? existingDeliveries.map(delivery =>
         delivery.id === editingId ? newDelivery : delivery
        )
        : [...existingDeliveries, newDelivery];

     await saveDeliveries(updatedDeliveries);

    setDeliveries(updatedDeliveries);

        Alert.alert(
            editingId ? 'Delivery updated' : 'Delivery saved',
            'Your delivery has been recorded successfully.'
        );

  resetForm();

  } catch {
    Alert.alert('Error', 'Unable to save the delivery.');
  } finally {
    setSaving(false);
  } 
}

    function resetForm() {
      setSelectedProduct(null);
      setCases('');
      setBottles('');
      setSearch('');
      setShowProducts(false);
      setEditingId(null);
      setDate(getToday());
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
        edges={['top', 'bottom']}
        style={{
            flex: 1,
            backgroundColor: '#F3F4F9',
        }}
    >
      <ScrollView
        style={{ flex: 1 }}
        automaticallyAdjustKeyboardInsets={true}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          padding: 20,
          paddingBottom: 60,
          gap: 20,
        }}
      >
        {/* Page Header */}
        <View className="flex-row items-center gap-3">
          <TouchableOpacity
            className="bg-stock-secondary rounded-xl p-3"
            onPress={() => router.back()}
          >
            <Ionicons
              name="arrow-back-outline"
              size={22}
              color="#19233C"
            />
          </TouchableOpacity>

          <View className="flex-1">
            <Text className="text-2xl font-bold text-stock-primary">
              Deliveries
            </Text>

            <Text className="text-xs text-stock-muted mt-1">
              MANAGE INCOMING STOCK
            </Text>
          </View>

          <View className="bg-stock-secondary rounded-xl p-3">
            <Ionicons
              name="cube-outline"
              size={24}
              color="#19233C"
            />
          </View>
        </View>

        {/* Introduction */}
        <View className="bg-stock-primary rounded-2xl p-5 gap-2">
          <Text className="text-xl font-semibold text-white">
            Record a delivery
          </Text>

          <Text className="text-sm text-stock-secondary">
            Keep track of stock received from your suppliers.
          </Text>
        </View>

        {/* Delivery Form */}
        <View className="bg-white rounded-2xl p-4 gap-5 border border-gray-200">

          {/* Delivery Date */}
          <View className="gap-2">
            <Text className="font-semibold text-stock-primary">
              Delivery date
            </Text>

            <View className="flex-row items-center gap-3 border border-gray-200 rounded-xl p-3">
              <Ionicons
                name="calendar-outline"
                size={22}
                color="#687187"
              />

              <TextInput
                className="flex-1 text-stock-primary"
                value={date}
                onChangeText={setDate}
                placeholder="YYYY-MM-DD"
                maxLength={10}
              />
            </View>

            <Text className="text-xs text-stock-muted">
              Format: YYYY-MM-DD
            </Text>
          </View>

          {/* Product Selection */}
          <View className="gap-2">
            <Text className="font-semibold text-stock-primary">
              Product
            </Text>

            <TouchableOpacity
              className="flex-row items-center justify-between border border-gray-200 rounded-xl p-4"
              onPress={() => setShowProducts(!showProducts)}
            >
              <Text className="flex-1 text-stock-primary">
                {selectedProduct
                  ? selectedProduct.name
                  : 'Select a product'}
              </Text>

              <Ionicons
                name={
                  showProducts
                    ? 'chevron-up-outline'
                    : 'chevron-down-outline'
                }
                size={20}
                color="#687187"
              />
            </TouchableOpacity>

            {showProducts && (
              <View className="border border-gray-200 rounded-xl p-3 gap-3">

                <View className="flex-row items-center gap-2 bg-stock-background rounded-xl p-3">
                  <Ionicons
                    name="search-outline"
                    size={20}
                    color="#687187"
                  />

                  <TextInput
                    className="flex-1 text-stock-primary"
                    placeholder="Search products..."
                    placeholderTextColor="#687187"
                    value={search}
                    onChangeText={setSearch}
                  />
                </View>

                {filteredProducts.length === 0 ? (
                  <Text className="text-sm text-stock-muted p-2">
                    No products found.
                  </Text>
                ) : (
                  filteredProducts.map(product => (
                    <TouchableOpacity
                      key={product.id}
                      className="border-b border-gray-100 p-3 gap-1"
                      onPress={() => {
                        setSelectedProduct(product);
                        setShowProducts(false);
                        setSearch('');
                      }}
                    >
                      <Text className="font-semibold text-stock-primary">
                        {product.name}
                      </Text>

                      <Text className="text-xs text-stock-muted">
                        {product.category} · {product.caseSize ?? 0} bottles per case
                      </Text>
                    </TouchableOpacity>
                  ))
                )}
              </View>
            )}
          </View>

          {/* Selected Product Information */}
          {selectedProduct && (
            <View className="bg-stock-secondary rounded-xl p-4 flex-row items-center gap-3">
              <Ionicons
                name="cube-outline"
                size={26}
                color="#19233C"
              />

              <View className="flex-1 gap-1">
                <Text className="font-semibold text-stock-primary">
                  {selectedProduct.name}
                </Text>

                <Text className="text-xs text-stock-muted">
                  {caseSize > 0
                    ? `${caseSize} bottles per case`
                    : 'Case size not configured'}
                </Text>
              </View>
            </View>
          )}

          {/* Quantity Inputs */}
          <View className="flex-row gap-3">

            <View className="flex-1 gap-2">
              <Text className="font-semibold text-stock-primary">
                Cases received
              </Text>

              <TextInput
                className="border border-gray-200 rounded-xl p-4 text-xl text-stock-primary"
                keyboardType="number-pad"
                placeholder="0"
                value={cases}
                onChangeText={value =>
                  updateQuantity(value, setCases)
                }
              />
            </View>

            <View className="flex-1 gap-2">
              <Text className="font-semibold text-stock-primary">
                Loose bottles
              </Text>

              <TextInput
                className="border border-gray-200 rounded-xl p-4 text-xl text-stock-primary"
                keyboardType="number-pad"
                placeholder="0"
                value={bottles}
                onChangeText={value =>
                  updateQuantity(value, setBottles)
                }
              />
            </View>

          </View>

          {/* Total Quantity */}
          <View className="bg-stock-secondary rounded-xl p-4 flex-row items-center justify-between">
            <View className="flex-1 gap-1">
              <Text className="font-semibold text-stock-primary">
                Total bottles received
              </Text>

              <Text className="text-xs text-stock-muted">
                Cases × case size + loose bottles
              </Text>
            </View>

            <Text className="text-3xl font-bold text-stock-primary">
              {totalBottles}
            </Text>
          </View>

          {/* Save Button */}
          <Button
            className="bg-stock-accent rounded-xl"
            onPress={saveDelivery}
            isDisabled={saving}
          >
            <Ionicons
              name="checkmark-outline"
              size={22}
              color="#19233C"
            />

            <Button.Label className="font-semibold text-stock-primary">
              {saving ? 'Saving...' : 'Save Delivery'}
            </Button.Label>
          </Button>

        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
import { Ionicons } from '@expo/vector-icons';
import { Button } from 'heroui-native';
import { ScrollView, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function HomeScreen() {
  return (
    <SafeAreaView edges={['top']}
    className="flex-1 ng-stock-background"
    >
      <ScrollView
      showsVerticalScrollIndicator={false}
      contentContainerStyle={{
        padding: 20,
        paddingBottom: 30,
        gap: 20,
      }}
      >
        {/*Page Header*/}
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

        {/*Welcome Section*/}
        <View>
          <Text className="text-xl font-semibold text-stock-primary">
            Ready for a fresh count?
          </Text>

          <Text className="text-sm text-stock-muted mt-1">
            Let's organize your stock.
          </Text>
        </View>

        {/*Start stocktake Card*/}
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
          onPress={() => console.log('Start new stocktake')}
          >
            <Ionicons
            name="add"
            size={20}
            color="#19233C"
            />

            <Button.Label className="text-stock-primary font-semibold">
              Start New Stocktake
            </Button.Label>
          </Button>
          
        </View>

        {/*Statistics Cards */}
        <View className="flex-row gap-3">

          {/*Total Products Card */}
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-200">
            <View className="flex-row items-center justify-between">

              <Text className="text-3xl font-bold text-stock-primary">
                5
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
          </View>

          {/*Total Locations Card*/}
          <View className="flex-1 bg-white rounded-2xl p-4 border border-gray-200">
            <View className="flex-row items-center justify-between">

              <Text className="text-3xl font-bold text-stock-primary">
                3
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

        {/*Current Stocktake Card*/}
        <View className="bg-white rounded-2xl p-4 gap-3 border border-gray-200">
          
          <View className="flex-row items-center justify-between">

            <Text className="text-base font-semibold text-stock-primary">
              This week's stocktake
            </Text>

            <View className="bg-stock-secondary rounded-full px-3 py-1">
              <Text className="text-xs font-medium text-stock-primary">
                Draft
              </Text>
            </View>

          </View>

          <Text className="text-sm text-stock-muted">
            2 of 3 locations counted
          </Text>

          {/* Progress Bar*/}
          <View className="h-2 bg-stock-secondary rounded-full overflow-hidden">
            <View
            className="h-full bg-stock-primary rounded-full"
            style={{ width: '66.67%' }}
            />
          </View>

          <Button 
          className="bg-stock-secondary rounded-xl"
          onPress={() => console.log('COntinue draft')}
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

      </ScrollView>
    </SafeAreaView>
  );
}
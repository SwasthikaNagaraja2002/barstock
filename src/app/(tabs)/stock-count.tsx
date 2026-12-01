import { Text, View } from 'react-native';

export default function StockCountScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-stock-background">
      <Text className="text-2xl font-bold text-stock-primary">
        Stock Count
      </Text>

      <Text className="text-stock-muted mt-2">
        Count your stock by location.
      </Text>
    </View>
  );
}
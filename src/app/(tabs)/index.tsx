import { Button } from 'heroui-native';
import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View className="flex-1 items-center justify-center bg-stock-background gap 4">
      <Text className="text-3xl font-bold text-stock-primary">
        StockSmart
      </Text>

      <Text className="test-stock-muted">
        Bar Inventory Management
      </Text>

      <Button
      className="bg-stock-accent"
      onPress={() => console.log('Button works!')}
      >
        <Button.Label className="text-stock-primary">
          Start New Stock
        </Button.Label>
      </Button>

    </View>
  );
}
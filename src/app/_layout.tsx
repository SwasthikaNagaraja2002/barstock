import '../../global.css';

import { Stack } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

export default function RootLayout() {
  return ( 
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider>
        <Stack>
          <Stack.Screen 
          name="(tabs)" 
          options={{ headerShown: false }} 
          />
          
           <Stack.Screen
            name="item-form"
            options={{ title: 'Stock Item' }}
          />
          
          <Stack.Screen
          name="ingredient"
          options={{ title: 'Ingredient' }}
          />

          <Stack.Screen
          name="deliveries"
          options={{ headerShown: false }}
          />
        </Stack>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  );
}


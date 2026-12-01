import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: '#19233C',
        tabBarInactiveTintColor: '#EAE5FA',

        tabBarStyle: {
          position: 'absolute',
          bottom: Math.max(insets.bottom, 12),
          marginHorizontal: 16,
          height: 64,
          borderRadius: 999,
          backgroundColor: 'transparent',
          borderTopWidth: 0,
          paddingHorizontal: 5,
          paddingTop: 5,
          paddingBottom: 5,
          elevation: 0,
          overflow: 'hidden',
        },

        tabBarBackground: () => (
          <View style={styles.glassContainer}>
            <BlurView
              intensity={80}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />

            <View style={styles.midnightOverlay} />
          </View>
        ),

        tabBarItemStyle: {
          borderRadius: 30,
          marginHorizontal: 2,
          overflow: 'hidden',
        },

        tabBarActiveBackgroundColor: '#B8A9E8',

        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'home' : 'home-outline'}
              size={21}
              color={focused ? '#19233C' : '#EAE5FA'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="stock-count"
        options={{
          title: 'Stock Count',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'clipboard' : 'clipboard-outline'}
              size={21}
              color={focused ? '#19233C' : '#EAE5FA'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="catalogue"
        options={{
          title: 'Products',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'cube' : 'cube-outline'}
              size={21}
              color={focused ? '#19233C' : '#EAE5FA'}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ focused }) => (
            <Ionicons
              name={focused ? 'stats-chart' : 'stats-chart-outline'}
              size={21}
              color={focused ? '#19233C' : '#EAE5FA'}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  glassContainer: {
    ...StyleSheet.absoluteFill,
    borderRadius: 40,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },

  midnightOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(25, 35, 60, 0.88)',
  },
});
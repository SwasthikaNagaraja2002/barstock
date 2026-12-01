import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#19233C',
        tabBarInactiveTintColor: '#687187',
        tabBarStyle: {
          backgroundColor: '#FFFFFF',
          borderTopColor: '#EAE5FA',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Stock',
          headerShown: false,
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="beer"
              color={focused ? '#19233C' : '#687187'}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="catalogue"
        options={{
          title: 'Catalogue',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="search"
              color={focused ? '#19233C' : '#687187'}
              size={size}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="dashboard"
        options={{
          title: 'Dashboard',
          tabBarIcon: ({ focused, size }) => (
            <Ionicons
              name="stats-chart"
              color={focused ? '#19233C' : '#687187'}
              size={size}
            />
          ),
        }}
      />
    </Tabs>
  );
}
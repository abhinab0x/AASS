import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  House,
  Users,
  Store,
  Bell,
  Menu,
  type LucideIcon,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

type TabIconProps = {
  icon: LucideIcon;
  focused: boolean;
};

function TabIcon({
  icon: Icon,
  focused,
}: TabIconProps) {
  const color = focused
    ? Palette.primary
    : Palette.textSecondary;

  return (
    <View
      style={[
        styles.iconContainer,
        focused && styles.activeIconContainer,
      ]}
    >
      <Icon
        size={23}
        color={color}
        strokeWidth={focused ? 2.5 : 1.8}
      />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,

        tabBarActiveTintColor: Palette.primary,
        tabBarInactiveTintColor: Palette.textSecondary,

        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',

        tabBarStyle: [
          styles.tabBar,
          {
            height: 64 + insets.bottom,
            paddingBottom: insets.bottom + 6,
          },
        ],
        tabBarLabelStyle: styles.label,
        tabBarItemStyle: styles.tabItem,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              icon={House}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="community"
        options={{
          title: 'Community',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              icon={Users}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="marketplace"
        options={{
          title: 'Market',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              icon={Store}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              icon={Bell}
              focused={focused}
            />
          ),
        }}
      />

      <Tabs.Screen
        name="menu"
        options={{
          title: 'Menu',
          tabBarIcon: ({ focused }) => (
            <TabIcon
              icon={Menu}
              focused={focused}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: Palette.white,
    borderTopColor: '#E7ECE7',
    borderTopWidth: 1,
    paddingTop: 7,

    shadowColor: '#123D29',
    shadowOffset: {
      width: 0,
      height: -3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 12,

    elevation: 8,
  },

  tabItem: {
    paddingVertical: 2,
  },

  label: {
    fontSize: 10,
    fontWeight: '600',
  },

  iconContainer: {
    width: 46,
    height: 30,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },

  activeIconContainer: {
    backgroundColor: '#DCFCE7',
  },
});
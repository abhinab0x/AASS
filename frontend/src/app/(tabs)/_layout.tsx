
import { Tabs } from 'expo-router';

import {
  StyleSheet,
  View,
} from 'react-native';

import {
  House,
  Users,
  Store,
  Bell,
  Menu,
  type LucideIcon,
} from 'lucide-react-native';

import {
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import { Palette } from '@/constants/design';

import QueryProvider from '@/providers/QueryProvider';


// ==========================================
// TAB ICON
// ==========================================

interface TabIconProps {
  icon: LucideIcon;
  focused: boolean;
}

function TabIcon({
  icon: Icon,
  focused,
}: TabIconProps) {

  return (
    <View
      style={[
        styles.iconContainer,
        focused && styles.activeIconContainer,
      ]}
    >
      <Icon
        size={23}
        color={
          focused
            ? Palette.primary
            : Palette.textSecondary
        }
        strokeWidth={focused ? 2.5 : 1.8}
      />
    </View>
  );
}


// ==========================================
// AUTHENTICATED TAB NAVIGATION
// ==========================================

export default function TabsLayout() {

  const insets = useSafeAreaInsets();

  return (
    <QueryProvider>

      <Tabs
        screenOptions={{
          headerShown: false,

          tabBarActiveTintColor: Palette.primary,

          tabBarInactiveTintColor:
            Palette.textSecondary,

          tabBarHideOnKeyboard: true,

          tabBarLabelPosition: 'below-icon',

          tabBarStyle: [
            styles.tabBar,
            {
              height: 64 + insets.bottom,
              paddingBottom: insets.bottom + 6,
            },
          ],

          tabBarLabelStyle: styles.tabBarLabel,

          tabBarItemStyle: styles.tabBarItem,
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

    </QueryProvider>
  );
}


// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  tabBar: {
    backgroundColor: Palette.white,
    borderTopColor: '#E7ECE7',
    borderTopWidth: 1,
    paddingTop: 7,

    shadowColor: '#123D29',
    shadowOpacity: 0.05,
    shadowRadius: 12,

    elevation: 8,
  },

  tabBarItem: {
    paddingVertical: 2,
  },

  tabBarLabel: {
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
    backgroundColor: Palette.primaryLight,
  },

});

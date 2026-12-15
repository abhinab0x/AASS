import type { ReactNode } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import {
  ArrowLeft,
  Sprout,
  Leaf,
} from 'lucide-react-native';

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: ReactNode;
};

export default function AuthLayout({
  title,
  subtitle,
  children,
}: AuthLayoutProps) {
  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="light" />

      <KeyboardAvoidingView
        style={styles.container}
        behavior={
          Platform.OS === 'ios' ? 'padding' : undefined
        }
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.hero}>
            <View
              pointerEvents="none"
              style={styles.circleOne}
            />

            <View
              pointerEvents="none"
              style={styles.circleTwo}
            />

            <View
              pointerEvents="none"
              style={styles.decorativeLeaf}
            >
              <Leaf
                size={130}
                color="rgba(255,255,255,0.08)"
                strokeWidth={1}
              />
            </View>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              style={styles.backButton}
              onPress={() => {
                if (router.canGoBack()) {
                  router.back();
                } else {
                  router.replace('/');
                }
              }}
            >
              <ArrowLeft size={22} color="#FFFFFF" />
            </Pressable>

            <View style={styles.brand}>
              <View style={styles.logo}>
                <Sprout size={24} color="#C9F0A6" />
              </View>

              <Text style={styles.brandText}>
                AgroSense
              </Text>
            </View>

            <Text style={styles.title}>{title}</Text>

            <Text style={styles.subtitle}>
              {subtitle}
            </Text>
          </View>

          <View style={styles.form}>
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#123D29',
  },
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    backgroundColor: '#F8FAF6',
  },
  hero: {
    backgroundColor: '#123D29',
    paddingHorizontal: 26,
    paddingTop: 12,
    paddingBottom: 54,
    overflow: 'hidden',
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 26,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 22,
  },
  logo: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 23,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -0.7,
  },
  title: {
    fontSize: 34,
    fontWeight: '800',
    color: '#FFFFFF',
    letterSpacing: -1.2,
    marginBottom: 10,
  },
  subtitle: {
    color: '#C9E1D1',
    fontSize: 15,
    lineHeight: 23,
    maxWidth: 290,
  },
  circleOne: {
    position: 'absolute',
    width: 240,
    height: 240,
    borderRadius: 120,
    backgroundColor: 'rgba(255,255,255,0.035)',
    right: -100,
    top: -90,
  },
  circleTwo: {
    position: 'absolute',
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: 'rgba(255,255,255,0.035)',
    right: -70,
    bottom: -100,
  },
  decorativeLeaf: {
    position: 'absolute',
    right: -20,
    bottom: 10,
    transform: [{ rotate: '-20deg' }],
  },
  form: {
    flex: 1,
    marginTop: -24,
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    backgroundColor: '#F8FAF6',
    paddingHorizontal: 26,
    paddingTop: 30,
    paddingBottom: 32,
    gap: 20,
  },
});
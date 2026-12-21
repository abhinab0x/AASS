import {
  useCallback,
  useState,
} from 'react';

import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { StatusBar } from 'expo-status-bar';

import {
  SafeAreaView,
} from 'react-native-safe-area-context';

import {
  CircleUserRound,
  ShieldCheck,
  LayoutGrid,
  Bookmark,
  ChevronRight,
  Lock,
  Sprout,
  Sparkles,
  Radio,
  CloudSun,
  Leaf,
  type LucideIcon,
} from 'lucide-react-native';

import Button from '@/components/ui/Button';

import SavedPostsModal from '@/components/feed/SavedPostsModal';

import AssistantModal from '@/components/assistant/AssistantModal';

import { Palette } from '@/constants/design';

import { useAuthStore } from '@/stores/auth.store';

import {
  protectedClient,
} from '@/services/api/protected-client';

import { getApiError } from '@/utils/api-error';


// ==================================================
// FARMING TOOLS
// ==================================================

interface FarmingTool {
  title: string;
  icon: LucideIcon;
  color: string;
  background: string;
}

const FARMING_TOOLS: FarmingTool[] = [
  {
    title: 'AI assistant',
    icon: Sparkles,
    color: '#7E22CE',
    background: '#F3E8FF',
  },
  {
    title: 'IoT monitoring',
    icon: Radio,
    color: '#1D4ED8',
    background: '#DBEAFE',
  },
  {
    title: 'Weather',
    icon: CloudSun,
    color: '#92400E',
    background: '#FEF3C7',
  },
  {
    title: 'Crop health',
    icon: Leaf,
    color: '#166534',
    background: '#DCFCE7',
  },
];


// ==================================================
// MENU SCREEN
// ==================================================

export default function MenuScreen() {

  const user = useAuthStore(
    (state) => state.user
  );

  const logout = useAuthStore(
    (state) => state.logout
  );

  const loading = useAuthStore(
    (state) => state.isLoading
  );

  const status = useAuthStore(
    (state) => state.status
  );


  // ==================================================
  // MODAL STATES
  // ==================================================

  const [
    savedPostsVisible,
    setSavedPostsVisible,
  ] = useState(false);

  const [
    assistantVisible,
    setAssistantVisible,
  ] = useState(false);


  // ==================================================
  // AUTHENTICATION GUARD
  // ==================================================

  const canOpenSavedPosts =
    status === 'authenticated' &&
    user !== null &&
    user !== undefined &&
    !loading;

  const canOpenAssistant =
    canOpenSavedPosts;


  // ==================================================
  // USER DISPLAY NAME
  // ==================================================

  const displayName =
    [
      user?.first_name,
      user?.last_name,
    ]
      .filter(Boolean)
      .join(' ')
      .trim() ||
    user?.username ||
    'Farmer';


  // ==================================================
  // SAVED POSTS HANDLERS
  // ==================================================

  const openSavedPosts = useCallback(() => {

    const session =
      useAuthStore.getState();

    if (
      session.status !== 'authenticated' ||
      !session.user ||
      session.isLoading
    ) {
      return;
    }

    setSavedPostsVisible(true);

  }, []);

  const closeSavedPosts = useCallback(() => {

    setSavedPostsVisible(false);

  }, []);


  // ==================================================
  // ASSISTANT HANDLERS
  // ==================================================

  const openAssistant = useCallback(() => {

    const session =
      useAuthStore.getState();

    if (
      session.status !== 'authenticated' ||
      !session.user ||
      session.isLoading
    ) {
      return;
    }

    setAssistantVisible(true);

  }, []);

  const closeAssistant = useCallback(() => {

    setAssistantVisible(false);

  }, []);


  // ==================================================
  // LOGOUT
  // ==================================================

  async function handleLogout() {

    setSavedPostsVisible(false);
    setAssistantVisible(false);

    const success = await logout();

    const message =
      useAuthStore.getState().error;

    if (message) {

      Alert.alert(
        success
          ? 'Signed out'
          : 'Logout failed',
        message
      );

    }
  }

  function confirmLogout() {

    Alert.alert(
      'Log out?',
      'Are you sure you want to sign out of AgroSense?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Log Out',
          style: 'destructive',
          onPress: () => {
            void handleLogout();
          },
        },
      ]
    );

  }


  // ==================================================
  // DEVELOPMENT SESSION VERIFICATION
  // ==================================================

  async function testSession() {

    try {

      const response =
        await protectedClient.get(
          '/accounts/me/'
        );

      Alert.alert(
        'Session verified',
        `Authenticated as ${response.data.username}`
      );

    } catch (error) {

      Alert.alert(
        'Session check failed',
        getApiError(error)
      );

    }

  }


  // ==================================================
  // SCREEN INTERFACE
  // ==================================================

  return (

    <SafeAreaView
      edges={[
        'top',
        'left',
        'right',
      ]}
      style={styles.container}
    >

      <StatusBar style="light" />


      {/* MENU HEADER */}

      <View style={styles.header}>

        <View style={styles.headerTop}>

          <Text style={styles.title}>
            Menu
          </Text>

          <View style={styles.headerIcon}>

            <Sprout
              size={25}
              color="#BBF7D0"
            />

          </View>

        </View>

        <Text style={styles.subtitle}>
          Your complete digital farming toolkit.
        </Text>

      </View>


      {/* SCROLL CONTENT */}

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >


        {/* USER PROFILE */}

        <View style={styles.profileWrapper}>

          <View style={styles.profileCard}>

            <View style={styles.avatar}>

              <CircleUserRound
                size={40}
                color={Palette.primary}
              />

            </View>

            <View style={styles.profileDetails}>

              <Text style={styles.name}>
                {displayName}
              </Text>

              <Text style={styles.phone}>
                {user?.phone}
              </Text>

              <View style={styles.roleBadge}>

                <Sprout
                  size={12}
                  color="#BBF7D0"
                />

                <Text style={styles.roleText}>
                  {user?.role || 'farmer'}
                </Text>

              </View>

            </View>

          </View>

        </View>


        {/* MAIN SECTIONS */}

        <View style={styles.sections}>


          {/* PERSONAL SHORTCUTS */}

          <Text style={styles.sectionTitle}>
            YOUR SHORTCUTS
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Saved posts"
            accessibilityHint="Opens your personal knowledge library"
            accessibilityState={{
              disabled: !canOpenSavedPosts,
            }}
            disabled={!canOpenSavedPosts}
            onPress={openSavedPosts}
            style={({ pressed }) => [
              styles.savedCard,

              pressed &&
                styles.savedCardPressed,

              !canOpenSavedPosts &&
                styles.disabled,
            ]}
          >

            <View style={styles.savedCardTop}>

              <View style={styles.savedIcon}>

                <Bookmark
                  size={28}
                  color={Palette.primary}
                  fill={Palette.primaryLight}
                  strokeWidth={2}
                />

              </View>

              <View style={styles.savedDetails}>

                <Text style={styles.savedTitle}>
                  Saved posts
                </Text>

                <Text style={styles.savedSubtitle}>
                  Your knowledge library
                </Text>

              </View>

              <ChevronRight
                size={22}
                color={Palette.primary}
              />

            </View>

            <View style={styles.savedDivider} />

            <Text style={styles.savedDescription}>
              Revisit useful farming tips,
              expert advice and your favourite
              community posts.
            </Text>

            <View style={styles.privacyRow}>

              <Lock
                size={13}
                color={Palette.primaryDark}
              />

              <Text style={styles.privacyText}>
                Private collection
              </Text>

            </View>

          </Pressable>


          {/* FARMING TOOLS */}

          <Text style={styles.sectionTitle}>
            FARMING TOOLS
          </Text>

          <View style={styles.featureCard}>

            <View style={styles.featureHeader}>

              <View style={styles.featureIcon}>

                <LayoutGrid
                  size={25}
                  color={Palette.primary}
                />

              </View>

              <View style={styles.featureDetails}>

                <Text style={styles.featureTitle}>
                  Everything you need to grow
                </Text>

                <Text style={styles.featureText}>
                  More tools coming soon
                </Text>

              </View>

            </View>


            {/* FARMING TOOLS GRID */}

            <View style={styles.toolsGrid}>

              {FARMING_TOOLS.map((tool) => {

                const Icon = tool.icon;

                const isAssistant =
                  tool.title === 'AI assistant';

                return (

                  <Pressable
                    key={tool.title}
                    disabled={
                      !isAssistant ||
                      !canOpenAssistant
                    }
                    onPress={openAssistant}
                    accessibilityRole={
                      isAssistant
                        ? 'button'
                        : undefined
                    }
                    accessibilityLabel={tool.title}
                    style={({ pressed }) => [
                      styles.toolCard,

                      isAssistant &&
                        styles.activeToolCard,

                      pressed &&
                        styles.savedCardPressed,
                    ]}
                  >

                    <View
                      style={[
                        styles.toolIcon,
                        {
                          backgroundColor:
                            tool.background,
                        },
                      ]}
                    >

                      <Icon
                        size={23}
                        color={tool.color}
                      />

                    </View>

                    <Text style={styles.toolTitle}>
                      {tool.title}
                    </Text>

                    <Text
                      style={[
                        styles.toolStatus,

                        isAssistant &&
                          styles.activeToolStatus,
                      ]}
                    >
                      {isAssistant
                        ? 'Open assistant'
                        : 'Coming soon'}
                    </Text>

                  </Pressable>

                );

              })}

            </View>

          </View>


          {/* ACCOUNT AND SECURITY */}

          <Text style={styles.sectionTitle}>
            ACCOUNT &amp; SECURITY
          </Text>

          <View style={styles.accountCard}>

            <View style={styles.securityRow}>

              <View style={styles.securityIcon}>

                <ShieldCheck
                  size={26}
                  color={Palette.primary}
                />

              </View>

              <View style={styles.securityDetails}>

                <Text style={styles.securityTitle}>
                  Secure session
                </Text>

                <Text style={styles.securityText}>
                  Your account is authenticated.
                </Text>

              </View>

            </View>

            <View style={styles.accountDivider} />

            {__DEV__ && (

              <Button
                title="Test Session"
                variant="outline"
                disabled={loading}
                onPress={testSession}
              />

            )}

            <Button
              title="Log Out"
              variant="outline"
              loading={loading}
              disabled={loading}
              onPress={confirmLogout}
            />

          </View>


          {/* FOOTER */}

          <View style={styles.footer}>

            <Sprout
              size={18}
              color={Palette.primary}
            />

            <Text style={styles.footerText}>
              AgroSense · Growing together
            </Text>

          </View>

        </View>

      </ScrollView>


      {/* SAVED POSTS INTERFACE */}

      <SavedPostsModal
        visible={
          savedPostsVisible &&
          status === 'authenticated'
        }
        onClose={closeSavedPosts}
      />


      {/* AI ASSISTANT INTERFACE */}

      <AssistantModal
        visible={
          assistantVisible &&
          status === 'authenticated'
        }
        onClose={closeAssistant}
      />

    </SafeAreaView>

  );

}


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: '#123D29',
  },


  // HEADER

  header: {
    backgroundColor: '#123D29',
    paddingHorizontal: 20,
    paddingTop: 14,
    paddingBottom: 18,
    gap: 7,
  },

  headerTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },

  headerIcon: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#20543B',
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: 32,
    fontWeight: '800',
    color: Palette.white,
    letterSpacing: -0.8,
  },

  subtitle: {
    fontSize: 13,
    lineHeight: 20,
    color: '#BBF7D0',
  },


  // SCROLL CONTENT

  scrollView: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  content: {
    paddingBottom: 24,
  },

  sections: {
    padding: 16,
    gap: 16,
  },


  // USER PROFILE

  profileWrapper: {
    backgroundColor: '#123D29',
    paddingHorizontal: 16,
    paddingBottom: 22,
  },

  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    backgroundColor: '#20543B',
    borderRadius: 22,
    padding: 20,
    borderWidth: 1,
    borderColor: '#34694C',
  },

  avatar: {
    width: 70,
    height: 70,
    borderRadius: 35,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  profileDetails: {
    flex: 1,
    minWidth: 0,
    gap: 6,
  },

  name: {
    fontSize: 22,
    fontWeight: '800',
    color: Palette.white,
  },

  phone: {
    fontSize: 13,
    color: '#D1FAE5',
  },

  roleBadge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#34694C',
    borderRadius: 999,
    paddingHorizontal: 11,
    paddingVertical: 6,
    marginTop: 2,
  },

  roleText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#BBF7D0',
    textTransform: 'capitalize',
  },


  // SECTION HEADINGS

  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: Palette.textSecondary,
    letterSpacing: 1.1,
    marginTop: 4,
    marginLeft: 2,
  },


  // SAVED POSTS

  savedCard: {
    backgroundColor: Palette.white,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: '#D1E7D7',
    padding: 18,
    gap: 15,
    shadowColor: '#123D29',
    shadowOffset: {
      width: 0,
      height: 3,
    },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
  },

  savedCardPressed: {
    opacity: 0.8,
    transform: [
      {
        scale: 0.985,
      },
    ],
  },

  savedCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },

  savedIcon: {
    width: 58,
    height: 58,
    borderRadius: 18,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  savedDetails: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  savedTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Palette.text,
  },

  savedSubtitle: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.primaryDark,
  },

  savedDivider: {
    height: 1,
    backgroundColor: '#E7F0E9',
  },

  savedDescription: {
    fontSize: 13,
    lineHeight: 21,
    color: Palette.textSecondary,
  },

  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#F0FDF4',
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 20,
  },

  privacyText: {
    fontSize: 11,
    fontWeight: '600',
    color: Palette.primaryDark,
  },


  // FARMING TOOLS

  featureCard: {
    backgroundColor: Palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 17,
    gap: 17,
  },

  featureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  featureIcon: {
    width: 50,
    height: 50,
    borderRadius: 16,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  featureDetails: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  featureTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: Palette.text,
  },

  featureText: {
    fontSize: 12,
    lineHeight: 18,
    color: Palette.textSecondary,
  },

  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    rowGap: 10,
  },

  toolCard: {
    width: '48.5%',
    backgroundColor: '#F8FAF9',
    borderWidth: 1,
    borderColor: '#EDF2EE',
    borderRadius: 15,
    padding: 13,
    gap: 9,
  },

  activeToolCard: {
    backgroundColor: '#F0FDF4',
    borderColor: '#BBF7D0',
  },

  toolIcon: {
    width: 42,
    height: 42,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  toolTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.text,
  },

  toolStatus: {
    fontSize: 10,
    color: Palette.textSecondary,
  },

  activeToolStatus: {
    color: Palette.primary,
    fontWeight: '700',
  },


  // ACCOUNT AND SECURITY

  accountCard: {
    backgroundColor: Palette.white,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 18,
    gap: 14,
  },

  securityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  securityIcon: {
    width: 48,
    height: 48,
    borderRadius: 15,
    backgroundColor: Palette.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },

  securityDetails: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  securityTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: Palette.text,
  },

  securityText: {
    fontSize: 12,
    lineHeight: 18,
    color: Palette.textSecondary,
  },

  accountDivider: {
    height: 1,
    backgroundColor: Palette.border,
    marginVertical: 2,
  },


  // INTERACTION STATES

  disabled: {
    opacity: 0.5,
  },


  // FOOTER

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    paddingVertical: 12,
  },

  footerText: {
    fontSize: 12,
    color: Palette.textMuted,
    textAlign: 'center',
  },

});
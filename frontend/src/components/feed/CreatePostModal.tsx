
import { useRef, useState } from 'react';

import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import {
  X,
  Globe,
  Sprout,
  MessageSquare,
  CircleHelp,
  GraduationCap,
  Store,
  ImagePlus,
  CheckCircle2,
  Circle,
  AlertCircle,
  type LucideIcon,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';
import { Palette } from '@/constants/design';

import type { UserRole } from '@/types/auth';
import type { PostCategory } from '@/types/feed';

const MAX_CONTENT_LENGTH = 5000;
const FOREST = '#123D29';

interface CategoryOption {
  value: PostCategory;
  label: string;
  description: string;
  icon: LucideIcon;
  color: string;
  background: string;
  requiredRole?: UserRole;
}

const CATEGORIES: CategoryOption[] = [
  {
    value: 'general',
    label: 'General',
    description: 'Share something with the community',
    icon: MessageSquare,
    color: '#4B5563',
    background: '#F3F4F6',
  },
  {
    value: 'farm_update',
    label: 'Farm update',
    description: 'Share your farming journey',
    icon: Sprout,
    color: '#166534',
    background: '#DCFCE7',
  },
  {
    value: 'question',
    label: 'Question',
    description: 'Get help from the community',
    icon: CircleHelp,
    color: '#92400E',
    background: '#FEF3C7',
  },
  {
    value: 'expert_advice',
    label: 'Expert advice',
    description: 'Share professional agricultural knowledge',
    icon: GraduationCap,
    color: '#1D4ED8',
    background: '#DBEAFE',
    requiredRole: 'expert',
  },
  {
    value: 'market_update',
    label: 'Market update',
    description: 'Share agricultural market information',
    icon: Store,
    color: '#7E22CE',
    background: '#F3E8FF',
    requiredRole: 'supplier',
  },
];

export interface PostDraft {
  content: string;
  category: PostCategory;
  visibility: 'public';
}

interface CreatePostModalProps {
  visible: boolean;
  name: string;
  role: UserRole;
  avatarUrl?: string | null;
  initialCategory?: PostCategory;
  isPublishing?: boolean;
  error?: string | null;
  onClose: () => void;
  onPublish: (draft: PostDraft) => Promise<void>;
  onClearError?: () => void;
}

export default function CreatePostModal({
  visible,
  ...props
}: CreatePostModalProps) {
  return visible ? <PostComposer {...props} /> : null;
}

function PostComposer({
  name,
  role,
  avatarUrl,
  initialCategory = 'general',
  isPublishing = false,
  error,
  onClose,
  onPublish,
  onClearError,
}: Omit<CreatePostModalProps, 'visible'>) {
  const availableCategories = CATEGORIES.filter(
    (item) =>
      !item.requiredRole || item.requiredRole === role
  );

  const [content, setContent] = useState('');

  const [category, setCategory] = useState<PostCategory>(
    availableCategories.some(
      (item) => item.value === initialCategory
    )
      ? initialCategory
      : 'general'
  );

  const [localError, setLocalError] = useState<
    string | null
  >(null);

  const [submitting, setSubmitting] = useState(false);

  const submitLock = useRef(false);

  const busy = isPublishing || submitting;

  const trimmedContent = content.trim();

  const canPublish =
    trimmedContent.length > 0 &&
    content.length <= MAX_CONTENT_LENGTH &&
    availableCategories.some(
      (item) => item.value === category
    ) &&
    !busy;

  const roleLabel =
    role.charAt(0).toUpperCase() + role.slice(1);

  const displayedError = error || localError;

  function handleContentChange(value: string) {
    setContent(value);
    setLocalError(null);
    onClearError?.();
  }

  function handleClose() {
    if (busy || submitLock.current) {
      return;
    }

    if (!content.trim()) {
      onClose();
      return;
    }

    Alert.alert(
      'Discard this post?',
      'Your written content will be lost.',
      [
        {
          text: 'Keep editing',
          style: 'cancel',
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: onClose,
        },
      ]
    );
  }

  async function handlePublish() {
    if (submitLock.current || !canPublish) {
      return;
    }

    submitLock.current = true;
    setSubmitting(true);
    setLocalError(null);
    onClearError?.();

    try {
      await onPublish({
        content: trimmedContent,
        category,
        visibility: 'public',
      });
    } catch {
      setLocalError(
        'Unable to confirm publishing. Your draft has been preserved.'
      );
    } finally {
      submitLock.current = false;
      setSubmitting(false);
    }
  }

  return (
    <Modal
      visible
      animationType="slide"
      presentationStyle="fullScreen"
      onRequestClose={handleClose}
    >
      <SafeAreaView
        style={styles.container}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Close create post"
            accessibilityState={{
              disabled: busy,
            }}
            disabled={busy}
            onPress={handleClose}
            style={({ pressed }) => [
              styles.closeButton,
              pressed && styles.pressed,
              busy && styles.disabled,
            ]}
          >
            <X
              size={24}
              color={Palette.white}
              strokeWidth={2.2}
            />
          </Pressable>

          <Text style={styles.headerTitle}>
            Create post
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Publish post"
            accessibilityState={{
              disabled: !canPublish,
              busy,
            }}
            disabled={!canPublish}
            onPress={() => void handlePublish()}
            style={({ pressed }) => [
              styles.publishButton,
              !canPublish && styles.publishDisabled,
              pressed && styles.pressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator
                size="small"
                color={FOREST}
              />
            ) : (
              <Text style={styles.publishText}>
                Publish
              </Text>
            )}
          </Pressable>
        </View>

        <KeyboardAvoidingView
          style={styles.body}
          behavior={
            Platform.OS === 'ios'
              ? 'padding'
              : undefined
          }
        >
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.editorCard}>
              <View style={styles.authorRow}>
                <UserAvatar
                  name={name}
                  imageUrl={avatarUrl}
                  role={role}
                  size="lg"
                />

                <View style={styles.authorDetails}>
                  <Text
                    style={styles.authorName}
                    numberOfLines={1}
                  >
                    {name}
                  </Text>

                  <View style={styles.visibilityBadge}>
                    <Globe
                      size={13}
                      color={Palette.textSecondary}
                    />

                    <Text style={styles.visibilityText}>
                      Public · {roleLabel}
                    </Text>
                  </View>
                </View>
              </View>

              <TextInput
                accessibilityLabel="Post content"
                style={styles.contentInput}
                value={content}
                onChangeText={handleContentChange}
                placeholder="What's growing today?"
                placeholderTextColor={Palette.textMuted}
                multiline
                maxLength={MAX_CONTENT_LENGTH}
                textAlignVertical="top"
                editable={!busy}
                selectionColor={Palette.primary}
              />

              <View style={styles.counterRow}>
                <Text style={styles.editorHint}>
                  Share something meaningful.
                </Text>

                <Text
                  style={[
                    styles.counter,
                    content.length >= 4900 &&
                      styles.counterWarning,
                  ]}
                >
                  {content.length} / {MAX_CONTENT_LENGTH}
                </Text>
              </View>
            </View>

            {displayedError ? (
              <View
                accessibilityRole="alert"
                accessibilityLiveRegion="polite"
                style={styles.errorBanner}
              >
                <AlertCircle
                  size={20}
                  color={Palette.error}
                />

                <Text style={styles.errorText}>
                  {displayedError}
                </Text>
              </View>
            ) : null}

            <View style={styles.categorySection}>
              <Text style={styles.sectionTitle}>
                Choose a category
              </Text>

              <Text style={styles.sectionDescription}>
                Help the community discover your post.
              </Text>

              <View style={styles.categoryList}>
                {availableCategories.map((item) => {
                  const Icon = item.icon;

                  const selected =
                    category === item.value;

                  return (
                    <Pressable
                      key={item.value}
                      accessibilityRole="radio"
                      accessibilityState={{
                        checked: selected,
                        disabled: busy,
                      }}
                      accessibilityLabel={item.label}
                      disabled={busy}
                      onPress={() => {
                        setCategory(item.value);
                        setLocalError(null);
                        onClearError?.();
                      }}
                      style={({ pressed }) => [
                        styles.categoryCard,
                        selected &&
                          styles.categorySelected,
                        pressed && styles.pressed,
                      ]}
                    >
                      <View
                        style={[
                          styles.categoryIcon,
                          {
                            backgroundColor:
                              item.background,
                          },
                        ]}
                      >
                        <Icon
                          size={22}
                          color={item.color}
                          strokeWidth={2}
                        />
                      </View>

                      <View style={styles.categoryDetails}>
                        <Text
                          style={[
                            styles.categoryLabel,
                            selected &&
                              styles.categoryLabelSelected,
                          ]}
                        >
                          {item.label}
                        </Text>

                        <Text
                          style={
                            styles.categoryDescription
                          }
                        >
                          {item.description}
                        </Text>
                      </View>

                      {selected ? (
                        <CheckCircle2
                          size={22}
                          color={Palette.primary}
                        />
                      ) : (
                        <Circle
                          size={22}
                          color={Palette.textMuted}
                        />
                      )}
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <View style={styles.attachmentCard}>
              <View style={styles.attachmentIcon}>
                <ImagePlus
                  size={24}
                  color={Palette.primary}
                />
              </View>

              <View style={styles.categoryDetails}>
                <Text style={styles.categoryLabel}>
                  Add photos
                </Text>

                <Text
                  style={styles.categoryDescription}
                >
                  Available in a future update
                </Text>
              </View>

              <View style={styles.soonBadge}>
                <Text style={styles.soonText}>
                  Soon
                </Text>
              </View>
            </View>

            <View style={styles.footer}>
              <Sprout
                size={17}
                color={Palette.primary}
              />

              <Text style={styles.footerText}>
                Connecting farmers. Growing together.
              </Text>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FOREST,
  },

  header: {
    minHeight: 66,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 10,
    gap: 12,
    backgroundColor: FOREST,
  },

  closeButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
  },

  headerTitle: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: Palette.white,
    letterSpacing: -0.5,
  },

  publishButton: {
    minWidth: 88,
    minHeight: 44,
    borderRadius: 12,
    paddingHorizontal: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#C9F0A6',
  },

  publishDisabled: {
    opacity: 0.45,
  },

  publishText: {
    fontSize: 14,
    fontWeight: '800',
    color: FOREST,
  },

  pressed: {
    opacity: 0.75,
  },

  disabled: {
    opacity: 0.45,
  },

  body: {
    flex: 1,
    backgroundColor: '#F5F7F5',
  },

  scrollContent: {
    paddingBottom: 24,
  },

  editorCard: {
    backgroundColor: Palette.white,
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: Palette.border,
  },

  authorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  authorDetails: {
    flex: 1,
    alignItems: 'flex-start',
    gap: 6,
  },

  authorName: {
    fontSize: 17,
    fontWeight: '800',
    color: Palette.text,
  },

  visibilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    gap: 6,
  },

  visibilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
  },

  contentInput: {
    minHeight: 190,
    fontSize: 19,
    lineHeight: 29,
    color: Palette.text,
    paddingTop: 22,
    paddingBottom: 16,
  },

  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 14,
  },

  editorHint: {
    fontSize: 12,
    color: Palette.textMuted,
  },

  counter: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.textSecondary,
    fontVariant: ['tabular-nums'],
  },

  counterWarning: {
    color: '#92400E',
  },

  categorySection: {
    paddingHorizontal: 16,
    paddingTop: 24,
  },

  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: Palette.text,
    letterSpacing: -0.4,
  },

  sectionDescription: {
    fontSize: 13,
    color: Palette.textSecondary,
    lineHeight: 20,
    marginTop: 5,
  },

  categoryList: {
    gap: 10,
    marginTop: 16,
  },

  categoryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 13,
    minHeight: 78,
    borderRadius: 16,
    borderWidth: 1.5,
    borderColor: '#E4E9E4',
    backgroundColor: Palette.white,
  },

  categorySelected: {
    borderColor: Palette.primary,
    backgroundColor: '#F0FDF4',
  },

  categoryIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },

  categoryDetails: {
    flex: 1,
    gap: 4,
  },

  categoryLabel: {
    fontSize: 14,
    fontWeight: '700',
    color: Palette.text,
  },

  categoryLabelSelected: {
    color: Palette.primaryDark,
  },

  categoryDescription: {
    fontSize: 12,
    lineHeight: 18,
    color: Palette.textSecondary,
  },

  attachmentCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginHorizontal: 16,
    marginTop: 20,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E4E9E4',
    backgroundColor: Palette.white,
  },

  attachmentIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Palette.primaryLight,
  },

  soonBadge: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
  },

  soonText: {
    fontSize: 11,
    fontWeight: '700',
    color: Palette.textSecondary,
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    marginTop: 16,
    padding: 14,
    borderRadius: 12,
    backgroundColor: '#FEF2F2',
  },

  errorText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 20,
    color: '#991B1B',
  },

  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: 6,
    paddingHorizontal: 20,
    paddingTop: 28,
  },

  footerText: {
    fontSize: 12,
    fontWeight: '500',
    color: Palette.textSecondary,
  },
});

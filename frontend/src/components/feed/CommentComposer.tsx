
import {
  useRef,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import {
  Send,
  AlertCircle,
  X,
} from 'lucide-react-native';

import UserAvatar from '@/components/feed/UserAvatar';

import { Palette } from '@/constants/design';

import type { UserRole } from '@/types/auth';

interface CommentComposerProps {
  name: string;
  role: UserRole;
  avatarUrl?: string | null;

  maxLength?: number;

  isSubmitting?: boolean;
  disabled?: boolean;

  error?: string | null;

  onSubmit: (
    content: string
  ) => Promise<unknown>;

  onClearError?: () => void;

  onDraftChange?: (
    hasDraft: boolean
  ) => void;
}

const DEFAULT_MAX_LENGTH = 2000;

export default function CommentComposer({
  name,
  role,
  avatarUrl,
  maxLength = DEFAULT_MAX_LENGTH,
  isSubmitting = false,
  disabled = false,
  error,
  onSubmit,
  onClearError,
  onDraftChange,
}: CommentComposerProps) {
  const [content, setContent] =
    useState('');

  const [isFocused, setIsFocused] =
    useState(false);

  const [submitting, setSubmitting] =
    useState(false);

  const [localError, setLocalError] =
    useState<string | null>(null);

  const submissionLock = useRef(false);

  const busy =
    isSubmitting || submitting;

  const trimmedContent = content.trim();

  const characterCount = content.length;

  const nearLimit =
    characterCount >= maxLength * 0.9;

  const displayedError =
    error || localError;

  const canSubmit =
    !disabled &&
    !busy &&
    trimmedContent.length > 0 &&
    characterCount <= maxLength;

  function clearErrors() {
    setLocalError(null);
    onClearError?.();
  }

  function handleContentChange(
    value: string
  ) {
    if (submissionLock.current || busy) {
      return;
    }

    setContent(value);

    clearErrors();

    onDraftChange?.(
      value.trim().length > 0
    );
  }

  async function handleSubmit() {
    if (
      !canSubmit ||
      submissionLock.current
    ) {
      return;
    }

    submissionLock.current = true;

    setSubmitting(true);

    clearErrors();

    try {
      await onSubmit(trimmedContent);

      // Clear the draft only after the
      // server confirms successful creation.
      setContent('');

      onDraftChange?.(false);

    } catch {
      // Preserve the original draft when
      // the submission cannot be confirmed.
      setLocalError(
        'Unable to confirm your comment. ' +
        'Your draft has been preserved.'
      );

    } finally {
      submissionLock.current = false;

      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      {displayedError ? (
        <View
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          style={styles.errorBanner}
        >
          <AlertCircle
            size={18}
            color={Palette.error}
          />

          <Text style={styles.errorText}>
            {displayedError}
          </Text>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Dismiss comment error"
            onPress={clearErrors}
            style={({ pressed }) => [
              styles.dismissButton,
              pressed && styles.pressed,
            ]}
          >
            <X
              size={18}
              color="#991B1B"
            />
          </Pressable>
        </View>
      ) : null}

      <View style={styles.composerRow}>
        <View style={styles.avatarContainer}>
          <UserAvatar
            name={name}
            role={role}
            imageUrl={avatarUrl}
            size="sm"
          />
        </View>

        <View style={styles.inputColumn}>
          <View
            style={[
              styles.inputContainer,
              isFocused && styles.focusedInput,
              disabled && styles.disabledInput,
            ]}
          >
            <TextInput
              accessibilityLabel="Write a comment"
              value={content}
              onChangeText={handleContentChange}
              placeholder="Write a comment..."
              placeholderTextColor={
                Palette.textSecondary
              }
              selectionColor={Palette.primary}
              multiline
              maxLength={maxLength}
              editable={!disabled && !busy}
              textAlignVertical="top"
              autoCorrect
              autoCapitalize="sentences"
              onFocus={() =>
                setIsFocused(true)
              }
              onBlur={() =>
                setIsFocused(false)
              }
              style={styles.input}
            />
          </View>

          {characterCount > 0 || busy ? (
            <View style={styles.helperRow}>
              <Text
                style={styles.helperText}
                accessibilityLiveRegion="polite"
              >
                {busy
                  ? 'Publishing...'
                  : 'Be kind and respectful'}
              </Text>

              <Text
                style={[
                  styles.characterCount,
                  nearLimit &&
                    styles.characterWarning,
                ]}
              >
                {characterCount}/{maxLength}
              </Text>
            </View>
          ) : null}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Publish comment"
          accessibilityState={{
            disabled: !canSubmit,
            busy,
          }}
          disabled={!canSubmit}
          onPress={() => {
            void handleSubmit();
          }}
          style={({ pressed }) => [
            styles.sendButton,
            !canSubmit &&
              !busy &&
              styles.sendButtonDisabled,
            pressed &&
              styles.sendButtonPressed,
          ]}
        >
          {busy ? (
            <ActivityIndicator
              size="small"
              color={Palette.white}
            />
          ) : (
            <Send
              size={20}
              strokeWidth={2.2}
              color={
                canSubmit
                  ? Palette.white
                  : Palette.textMuted
              }
            />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: Palette.white,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 10,
    gap: 10,
  },

  composerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },

  avatarContainer: {
    paddingTop: 4,
  },

  inputColumn: {
    flex: 1,
    minWidth: 0,
    gap: 5,
  },

  inputContainer: {
    backgroundColor: '#F0F2F5',
    borderWidth: 1.5,
    borderColor: 'transparent',
    borderRadius: 22,
    paddingHorizontal: 13,
  },

  focusedInput: {
    backgroundColor: '#F0FDF4',
    borderColor: Palette.primary,
  },

  disabledInput: {
    opacity: 0.6,
  },

  input: {
    minHeight: 44,
    maxHeight: 132,
    paddingTop: 11,
    paddingBottom: 11,
    fontSize: 14,
    lineHeight: 21,
    color: Palette.text,
  },

  helperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    paddingHorizontal: 5,
    gap: 4,
  },

  helperText: {
    fontSize: 10,
    color: Palette.textSecondary,
  },

  characterCount: {
    fontSize: 10,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
    color: Palette.textSecondary,
  },

  characterWarning: {
    color: '#92400E',
  },

  sendButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },

  sendButtonDisabled: {
    backgroundColor: '#E5E7EB',
  },

  sendButtonPressed: {
    opacity: 0.8,
    transform: [{ scale: 0.94 }],
  },

  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 12,
    paddingLeft: 12,
    paddingVertical: 5,
    gap: 8,
  },

  errorText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
    color: '#991B1B',
  },

  dismissButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },

  pressed: {
    opacity: 0.65,
  },
});

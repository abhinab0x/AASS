import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';

import { Palette, Space } from '@/constants/design';

type ButtonProps = {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: 'primary' | 'outline';
};

export default function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = 'primary',
}: ButtonProps) {
  const isOutline = variant === 'outline';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{
        disabled: disabled || loading,
        busy: loading,
      }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        isOutline ? styles.outline : styles.primary,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator
          color={isOutline ? Palette.primary : Palette.white}
        />
      ) : (
        <Text
          style={[
            styles.text,
            isOutline && styles.outlineText,
          ]}
        >
          {title}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
button: {
  minHeight: 56,
  borderRadius: 14,
  paddingHorizontal: Space.xl,
  alignItems: 'center',
  justifyContent: 'center',
},
primary: {
  backgroundColor: Palette.primary,
  shadowColor: '#123D29',
  shadowOffset: {
    width: 0,
    height: 5,
  },
  shadowOpacity: 0.15,
  shadowRadius: 8,
  elevation: 3,
},
  outline: {
    borderWidth: 1.5,
    borderColor: Palette.primary,
    backgroundColor: 'transparent',
  },
  text: {
    color: Palette.white,
    fontSize: 16,
    fontWeight: '600',
  },
  outlineText: {
    color: Palette.primary,
  },
  disabled: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.85,
  },
});
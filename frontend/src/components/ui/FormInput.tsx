import { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  type TextInputProps,
} from 'react-native';
import {
  Eye,
  EyeOff,
  type LucideIcon,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

type FormInputProps = TextInputProps & {
  label: string;
  icon?: LucideIcon;
  error?: string;
  password?: boolean;
  prefix?: string;
};

export default function FormInput({
  label,
  icon: Icon,
  error,
  password = false,
  prefix,
  onFocus,
  onBlur,
  ...props
}: FormInputProps) {
  const [focused, setFocused] = useState(false);
  const [visible, setVisible] = useState(false);

  return (
    <View style={styles.container}>
      <Text style={styles.label}>{label}</Text>

      <View
        style={[
          styles.inputContainer,
          focused && styles.focused,
          !!error && styles.invalid,
        ]}
      >
        {Icon && (
          <Icon
            size={20}
            color={
              focused
                ? Palette.primary
                : Palette.textSecondary
            }
          />
        )}

        {prefix && (
          <View style={styles.prefix}>
            <Text style={styles.prefixText}>
              {prefix}
            </Text>
          </View>
        )}

        <TextInput
          {...props}
          accessibilityLabel={label}
          style={styles.input}
          placeholderTextColor="#9CA3AF"
          secureTextEntry={password && !visible}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />

        {password && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              visible ? 'Hide password' : 'Show password'
            }
            onPress={() => setVisible(!visible)}
            hitSlop={10}
          >
            {visible ? (
              <EyeOff
                size={20}
                color={Palette.textSecondary}
              />
            ) : (
              <Eye
                size={20}
                color={Palette.textSecondary}
              />
            )}
          </Pressable>
        )}
      </View>

      {!!error && (
        <Text style={styles.error}>{error}</Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: 7,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: Palette.text,
  },
  inputContainer: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1.2,
    borderColor: '#DCE5DC',
    borderRadius: 14,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 15,
  },
  focused: {
    borderColor: Palette.primary,
    backgroundColor: '#F7FCF8',
  },
  invalid: {
    borderColor: Palette.error,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    fontSize: 15,
    color: Palette.text,
    paddingVertical: 12,
  },
  prefix: {
    borderRightWidth: 1,
    borderRightColor: '#DCE5DC',
    paddingRight: 10,
  },
  prefixText: {
    fontSize: 15,
    fontWeight: '600',
    color: Palette.text,
  },
  error: {
    fontSize: 12,
    color: Palette.error,
    lineHeight: 18,
  },
});
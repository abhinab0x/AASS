import { useState } from 'react';

import {
  Image,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { UserRound } from 'lucide-react-native';

import type { UserRole } from '@/types/auth';

type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface UserAvatarProps {
  name?: string | null;
  imageUrl?: string | null;
  role?: UserRole;
  size?: AvatarSize;
}

const AVATAR_SIZES: Record<AvatarSize, number> = {
  xs: 28,
  sm: 36,
  md: 44,
  lg: 56,
  xl: 72,
};

const ROLE_COLORS = {
  farmer: {
    background: '#DCFCE7',
    foreground: '#166534',
  },

  expert: {
    background: '#DBEAFE',
    foreground: '#1D4ED8',
  },

  supplier: {
    background: '#FEF3C7',
    foreground: '#92400E',
  },
} as const;

function getInitials(name?: string | null): string {
  const cleanedName = name?.trim();

  if (!cleanedName) {
    return '';
  }

  const words = cleanedName.split(/\s+/);

  if (words.length === 1) {
    return Array.from(words[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();
  }

  return (
    Array.from(words[0])[0] +
    Array.from(words[words.length - 1])[0]
  ).toUpperCase();
}

export default function UserAvatar({
  name,
  imageUrl,
  role = 'farmer',
  size = 'md',
}: UserAvatarProps) {
  const [failedUrl, setFailedUrl] =
    useState<string | null>(null);

  const dimension = AVATAR_SIZES[size];

  const colors =
    ROLE_COLORS[role] ?? ROLE_COLORS.farmer;

  const initials = getInitials(name);

  const showImage =
    !!imageUrl && failedUrl !== imageUrl;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={
        name
          ? `${name}'s profile avatar`
          : 'User profile avatar'
      }
      style={[
        styles.container,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
          backgroundColor: colors.background,
        },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: imageUrl }}
          style={styles.image}
          resizeMode="cover"
          onError={() => {
            setFailedUrl(imageUrl);
          }}
        />
      ) : initials ? (
        <Text
          numberOfLines={1}
          style={[
            styles.initials,
            {
              color: colors.foreground,
              fontSize: dimension * 0.34,
            },
          ]}
        >
          {initials}
        </Text>
      ) : (
        <UserRound
          size={dimension * 0.5}
          color={colors.foreground}
          strokeWidth={1.8}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    flexShrink: 0,
  },

  image: {
    width: '100%',
    height: '100%',
  },

  initials: {
    fontWeight: '700',
    textAlign: 'center',
  },
});
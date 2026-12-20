
import { useEffect, useState } from 'react';

import {
  AccessibilityInfo,
  Animated,
  Easing,
  StyleSheet,
  View,
  type DimensionValue,
} from 'react-native';

import { Palette } from '@/constants/design';


// ==========================================
// SKELETON BLOCK
// ==========================================

interface SkeletonBlockProps {
  width: DimensionValue;
  height: number;
  radius?: number;
}

function SkeletonBlock({
  width,
  height,
  radius = 6,
}: SkeletonBlockProps) {
  return (
    <View
      style={[
        styles.block,
        {
          width,
          height,
          borderRadius: radius,
        },
      ]}
    />
  );
}


// ==========================================
// SKELETON POST CARD
// ==========================================

interface PostSkeletonProps {
  showImage?: boolean;
}

function PostSkeleton({
  showImage = false,
}: PostSkeletonProps) {
  return (
    <View style={styles.card}>

      {/* AUTHOR HEADER */}

      <View style={styles.header}>

        <SkeletonBlock
          width={44}
          height={44}
          radius={22}
        />

        <View style={styles.authorDetails}>

          <SkeletonBlock
            width="58%"
            height={14}
          />

          <SkeletonBlock
            width="36%"
            height={10}
          />

        </View>

        <SkeletonBlock
          width={24}
          height={8}
          radius={4}
        />

      </View>


      {/* POST CATEGORY */}

      <SkeletonBlock
        width={100}
        height={25}
        radius={14}
      />


      {/* POST CONTENT */}

      <View style={styles.content}>

        <SkeletonBlock
          width="100%"
          height={13}
        />

        <SkeletonBlock
          width="94%"
          height={13}
        />

        <SkeletonBlock
          width="78%"
          height={13}
        />

        <SkeletonBlock
          width="48%"
          height={13}
        />

      </View>


      {/* OPTIONAL POST IMAGE */}

      {showImage && (
        <SkeletonBlock
          width="100%"
          height={180}
          radius={10}
        />
      )}


      {/* ENGAGEMENT COUNTS */}

      <View style={styles.engagement}>

        <SkeletonBlock
          width={70}
          height={11}
        />

        <SkeletonBlock
          width={115}
          height={11}
        />

      </View>


      {/* POST ACTIONS */}

      <View style={styles.actions}>

        {[1, 2, 3].map((item) => (
          <View
            key={item}
            style={styles.action}
          >

            <SkeletonBlock
              width={20}
              height={20}
              radius={7}
            />

            <SkeletonBlock
              width={40}
              height={11}
            />

          </View>
        ))}

      </View>

    </View>
  );
}


// ==========================================
// ANIMATED FEED SKELETON
// ==========================================

export default function FeedSkeleton() {

  const [opacity] = useState(
    () => new Animated.Value(1)
  );

  const [reduceMotion, setReduceMotion] =
    useState(true);


  // ========================================
  // ACCESSIBILITY PREFERENCE
  // ========================================

  useEffect(() => {

    let mounted = true;

    AccessibilityInfo
      .isReduceMotionEnabled()
      .then((enabled) => {

        if (mounted) {
          setReduceMotion(enabled);
        }

      })
      .catch(() => {
        // Keep static placeholders if unavailable.
      });

    const subscription =
      AccessibilityInfo.addEventListener(
        'reduceMotionChanged',
        setReduceMotion
      );

    return () => {
      mounted = false;
      subscription.remove();
    };

  }, []);


  // ========================================
  // PULSE ANIMATION
  // ========================================

  useEffect(() => {

    if (reduceMotion) {

      opacity.setValue(1);

      return;

    }

    const animation = Animated.loop(

      Animated.sequence([

        Animated.timing(opacity, {
          toValue: 0.45,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
          isInteraction: false,
        }),

        Animated.timing(opacity, {
          toValue: 1,
          duration: 850,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
          isInteraction: false,
        }),

      ])

    );

    animation.start();

    return () => {
      animation.stop();
      opacity.setValue(1);
    };

  }, [opacity, reduceMotion]);


  // ========================================
  // SKELETON UI
  // ========================================

  return (
    <View
      accessible
      accessibilityLabel="Loading community posts"
      accessibilityState={{ busy: true }}
      style={styles.container}
    >

      <Animated.View style={{ opacity }}>

        <PostSkeleton />

        <View style={styles.separator} />

        <PostSkeleton showImage />

        <View style={styles.separator} />

        <PostSkeleton />

      </Animated.View>

    </View>
  );
}


// ==========================================
// STYLES
// ==========================================

const styles = StyleSheet.create({

  container: {
    backgroundColor: Palette.background,
  },

  block: {
    backgroundColor: '#E2E8E4',
  },

  card: {
    backgroundColor: Palette.white,
    padding: 16,
    gap: 15,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  authorDetails: {
    flex: 1,
    gap: 8,
  },

  content: {
    gap: 10,
    paddingVertical: 3,
  },

  engagement: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 6,
  },

  actions: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    borderTopWidth: 1,
    borderTopColor: Palette.border,
    paddingTop: 14,
    paddingBottom: 3,
  },

  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },

  separator: {
    height: 8,
    backgroundColor: Palette.background,
  },

});

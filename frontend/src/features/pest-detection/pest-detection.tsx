import { useState } from 'react';

import {
  ActivityIndicator,
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';

import * as ImagePicker from 'expo-image-picker';

import {
  ImagePlus,
  ScanSearch,
  Leaf,
  Camera,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

import { getApiError } from '@/utils/api-error';

import { pestService } from './pest.service';

import type {
  PestDetectionResponse,
} from './pest.types';


export default function PestDetectionScreen() {

  const [image, setImage] =
    useState<ImagePicker.ImagePickerAsset | null>(null);

  const [result, setResult] =
    useState<PestDetectionResponse | null>(null);

  const [loading, setLoading] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);


  // ========================================
  // SELECT IMAGE
  // ========================================

  async function pickImage() {

    try {

      setError(null);

      const selected =
        await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          allowsMultipleSelection: false,
          quality: 0.8,
        });

      if (selected.canceled) {
        return;
      }

      const asset = selected.assets[0];

      if (
        asset.fileSize &&
        asset.fileSize > 10 * 1024 * 1024
      ) {
        setError("Please select an image smaller than 10 MB.");
        return;
      }

      setImage(asset);
      setResult(null);

    } catch {

      setError("Unable to select an image.");

    }
  }

  // ========================================
  // CAPTURE IMAGE USING MOBILE CAMERA
  // ========================================

  async function takePhoto() {
    if (loading) {
      return;
    }

    try {
      setError(null);

      // Request camera permission
      const permission =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permission.granted) {
        setError("Please allow camera access to capture an image.");
        return;
      }

      // Open mobile camera
      const captured =
        await ImagePicker.launchCameraAsync({
          mediaTypes: ['images'],
          allowsEditing: false,
          quality: 0.8,
        });

      if (captured.canceled) {
        return;
      }

      const asset = captured.assets[0];

      // Validate image size
      if (
        asset.fileSize &&
        asset.fileSize > 10 * 1024 * 1024
      ) {
        setError("Please capture an image smaller than 10 MB.");
        return;
      }

      // Store captured image for pest prediction
      setImage(asset);
      setResult(null);

    } catch {
      setError("Unable to capture an image.");
    }
  }


  // ========================================
  // PEST PREDICTION
  // ========================================

  async function detectPest() {

    if (!image || loading) {
      return;
    }

    try {

      setLoading(true);
      setError(null);
      setResult(null);

      const prediction =
        await pestService.predict(image);

      setResult(prediction);

    } catch (err) {

      setError(getApiError(err));

    } finally {

      setLoading(false);

    }
  }


  // ========================================
  // SCREEN
  // ========================================

  return (

    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={styles.container}
    >

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >

        {/* HEADER */}

        <View style={styles.header}>

          <Leaf size={30} color="#BBF7D0" />

          <Text style={styles.title}>
            Identify Agricultural Pests
          </Text>

          <Text style={styles.subtitle}>
            Upload a clear insect photo to identify
            its possible pest category.
          </Text>

        </View>


        {/* IMAGE UPLOAD */}

        <View style={styles.card}>

          {image ? (

            <Image
              source={{ uri: image.uri }}
              style={styles.preview}
              resizeMode="contain"
              accessibilityLabel="Selected pest image"
            />

          ) : (

            <Pressable
              style={styles.uploadArea}
              onPress={pickImage}
              accessibilityRole="button"
            >

              <ImagePlus
                size={42}
                color={Palette.primary}
              />

              <Text style={styles.uploadTitle}>
                Select a pest image
              </Text>

              <Text style={styles.description}>
                JPG, PNG or WEBP
              </Text>

            </Pressable>

          )}


          {image && (

            <Pressable
              style={styles.secondaryButton}
              onPress={pickImage}
              disabled={loading}
              accessibilityRole="button"
            >

              <ImagePlus
                size={19}
                color={Palette.primary}
              />

              <Text style={styles.secondaryText}>
                Choose another image
              </Text>

            </Pressable>

          )}

          {/* ======================================== */}
          {/* MOBILE CAMERA BUTTON                     */}
          {/* ======================================== */}

          {Platform.OS !== 'web' && (
            <Pressable
              style={[
                styles.secondaryButton,
                { backgroundColor: '#F0FDF4' },
                loading && styles.disabled,
              ]}
              onPress={takePhoto}
              disabled={loading}
              accessibilityRole="button"
              accessibilityLabel="Take pest photo"
            >
              <Camera
                size={23}
                color={Palette.primary}
              />

              <Text style={styles.secondaryText}>
                Take Photo
              </Text>
            </Pressable>
          )}


          {/* DETECT BUTTON */}

          <Pressable
            style={[
              styles.detectButton,
              (!image || loading) &&
              styles.disabled,
            ]}
            onPress={detectPest}
            disabled={!image || loading}
            accessibilityRole="button"
          >

            {loading ? (

              <ActivityIndicator color="#FFFFFF" />

            ) : (

              <ScanSearch
                size={21}
                color="#FFFFFF"
              />

            )}

            <Text style={styles.detectText}>

              {loading
                ? 'Identifying pest...'
                : 'Identify Pest'}

            </Text>

          </Pressable>

        </View>


        {/* ERROR MESSAGE */}

        {error && (

          <View style={styles.errorCard}>

            <Text style={styles.errorText}>
              {error}
            </Text>

          </View>

        )}


        {/* PREDICTION RESULT */}

        {result && (

          <View style={styles.card}>

            <Text style={styles.sectionTitle}>
              Recognition Result
            </Text>

            <Text style={styles.description}>
              Most likely pest
            </Text>

            <Text style={styles.pestName}>
              {result.prediction.pest_name}
            </Text>

            <Text style={styles.confidence}>
              {result.prediction.confidence.toFixed(2)}%
            </Text>

            <Text style={styles.description}>
              Prediction confidence
            </Text>

            <View style={styles.progressTrack}>

              <View
                style={[
                  styles.progressFill,
                  {
                    width:
                      `${result.prediction.confidence}%`,
                  },
                ]}
              />

            </View>

            {result.low_confidence && (

              <Text style={styles.warningText}>
                Low confidence. Try uploading a
                clearer image of the insect.
              </Text>

            )}

            <View style={styles.divider} />

            <Text style={styles.sectionTitle}>
              Top 5 Possible Pests
            </Text>

            {result.top5.map((pest) => (

              <View
                key={pest.class_id}
                style={styles.predictionItem}
              >

                <View style={styles.predictionRow}>

                  <Text style={styles.predictionName}>
                    {pest.pest_name}
                  </Text>

                  <Text style={styles.predictionScore}>
                    {pest.confidence.toFixed(2)}%
                  </Text>

                </View>

                <View style={styles.progressTrack}>

                  <View
                    style={[
                      styles.progressFill,
                      {
                        width: `${pest.confidence}%`,
                      },
                    ]}
                  />

                </View>

              </View>

            ))}

            <Text style={styles.disclaimer}>
              AI predictions are limited to the
              102 pest categories in IP102 and may
              be incorrect.
            </Text>

          </View>

        )}

      </ScrollView>

    </SafeAreaView>

  );
}


// ==========================================
// STYLING
// ==========================================

const styles = StyleSheet.create({

  container: {
    flex: 1,
    backgroundColor: Palette.background,
  },

  content: {
    padding: 16,
    gap: 16,
    paddingBottom: 32,
  },

  header: {
    backgroundColor: '#123D29',
    borderRadius: 20,
    padding: 22,
    gap: 10,
  },

  title: {
    fontSize: 25,
    fontWeight: '800',
    color: '#FFFFFF',
  },

  subtitle: {
    fontSize: 14,
    color: '#D1FAE5',
    lineHeight: 21,
  },

  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#D1E7D7',
    padding: 17,
    gap: 14,
  },

  uploadArea: {
    minHeight: 210,
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: '#A7CDB2',
    borderRadius: 16,
    backgroundColor: '#F0FDF4',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },

  uploadTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: Palette.text,
  },

  description: {
    fontSize: 13,
    color: Palette.textSecondary,
  },

  preview: {
    width: '100%',
    height: 260,
    borderRadius: 14,
    backgroundColor: '#F4F7F3',
  },

  secondaryButton: {
    borderWidth: 1,
    borderColor: '#D1E7D7',
    borderRadius: 12,
    padding: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },

  secondaryText: {
    color: Palette.primary,
    fontWeight: '600',
  },

  detectButton: {
    backgroundColor: '#166534',
    padding: 16,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },

  detectText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },

  disabled: {
    opacity: 0.5,
  },

  sectionTitle: {
    fontSize: 19,
    fontWeight: '800',
    color: Palette.text,
  },

  pestName: {
    fontSize: 25,
    fontWeight: '800',
    color: '#166534',
  },

  confidence: {
    fontSize: 32,
    fontWeight: '800',
    color: '#166534',
  },

  progressTrack: {
    height: 8,
    backgroundColor: '#E7F0E9',
    borderRadius: 10,
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    backgroundColor: '#16A34A',
    borderRadius: 10,
  },

  predictionItem: {
    gap: 7,
  },

  predictionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },

  predictionName: {
    flex: 1,
    fontWeight: '600',
    color: Palette.text,
  },

  predictionScore: {
    color: '#166534',
    fontWeight: '700',
  },

  divider: {
    height: 1,
    backgroundColor: '#E7F0E9',
  },

  warningText: {
    backgroundColor: '#FEF3C7',
    color: '#92400E',
    padding: 12,
    borderRadius: 10,
  },

  errorCard: {
    backgroundColor: '#FEE2E2',
    borderRadius: 12,
    padding: 14,
  },

  errorText: {
    color: '#991B1B',
  },

  disclaimer: {
    fontSize: 12,
    color: Palette.textSecondary,
    lineHeight: 18,
  },

});
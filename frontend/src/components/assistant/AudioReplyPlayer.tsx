import {
  useEffect,
  useState,
} from 'react';

import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  useAudioPlayer,
  useAudioPlayerStatus,
} from 'expo-audio';

import {
  File,
  Paths,
} from 'expo-file-system';

import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';


// ==================================================
// TYPES
// ==================================================

interface AudioReplyPlayerProps {

  audioBase64: string;

  audioKind: 'test_tone' | 'speech' | null;

  disabled?: boolean;

}

interface PreparedAudio {

  uri: string;

  cleanup: () => void;

}


// ==================================================
// PREPARE PLAYABLE AUDIO
// ==================================================

async function prepareAudio(
  audioBase64: string
): Promise<PreparedAudio> {


  // ==================================================
  // WEB AUDIO
  // ==================================================

  if (Platform.OS === 'web') {

    const binary = atob(audioBase64);

    const bytes =
      new Uint8Array(binary.length);

    for (let i = 0; i < binary.length; i++) {

      bytes[i] = binary.charCodeAt(i);

    }

    const blob = new Blob(
      [bytes],
      {
        type: 'audio/wav',
      }
    );

    const uri =
      URL.createObjectURL(blob);

    return {

      uri,

      cleanup: () => {

        URL.revokeObjectURL(uri);

      },

    };

  }


  // ==================================================
  // ANDROID AND iOS AUDIO
  // ==================================================

  const file = new File(
    Paths.cache,
    `agrosense-reply-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2)}.wav`
  );

  try {

    file.create();

    await file.write(
      audioBase64,
      {
        encoding: 'base64',
      }
    );

    return {

      uri: file.uri,

      cleanup: () => {

        try {

          if (file.exists) {
            file.delete();
          }

        } catch {

          // Temporary file cleanup is best effort.

        }

      },

    };

  } catch (error) {

    try {

      if (file.exists) {
        file.delete();
      }

    } catch {}

    throw error;

  }

}


// ==================================================
// AUDIO PLAYER COMPONENT
// ==================================================

export default function AudioReplyPlayer({

  audioBase64,

  audioKind,

  disabled = false,

}: AudioReplyPlayerProps) {

  const player =
    useAudioPlayer(null);

  const status =
    useAudioPlayerStatus(player);

  const [error, setError] =
    useState<string | null>(null);


  // ==================================================
  // LOAD RETURNED AUDIO
  // ==================================================

  useEffect(() => {

    let active = true;

    let cleanup: (() => void) | null = null;

    async function loadAudio() {

      try {

        const audio =
          await prepareAudio(audioBase64);

        if (!active) {

          audio.cleanup();

          return;

        }

        cleanup = audio.cleanup;

        player.replace(audio.uri);

        setError(null);

      } catch {

        if (active) {

          setError(
            'अडियो तयार गर्न सकिएन।'
          );

        }

      }

    }

    void loadAudio();


    // Remove temporary audio when it is no longer used

    return () => {

      active = false;

      try {

        player.pause();

        player.replace(null);

      } catch {}

      cleanup?.();

    };

  }, [audioBase64, player]);


  // ==================================================
  // PAUSE DURING MICROPHONE RECORDING
  // ==================================================

  useEffect(() => {

    if (disabled) {

      player.pause();

    }

  }, [disabled, player]);


  // ==================================================
  // PLAY AND PAUSE
  // ==================================================

  async function togglePlayback() {

    if (
      disabled ||
      !status.isLoaded
    ) {
      return;
    }

    try {

      setError(null);

      if (status.playing) {

        player.pause();

        return;

      }

      if (
        status.didJustFinish ||
        (
          status.duration > 0 &&
          status.currentTime >= status.duration
        )
      ) {

        await player.seekTo(0);

      }

      player.play();

    } catch {

      setError(
        'अडियो बजाउन सकिएन। पुनः प्रयास गर्नुहोस्।'
      );

    }

  }


  // ==================================================
  // REPLAY AUDIO
  // ==================================================

  async function replayAudio() {

    if (
      disabled ||
      !status.isLoaded
    ) {
      return;
    }

    try {

      setError(null);

      await player.seekTo(0);

      player.play();

    } catch {

      setError(
        'अडियो पुनः बजाउन सकिएन।'
      );

    }

  }


  // ==================================================
  // PLAYBACK PROGRESS
  // ==================================================

  const duration =
    Number.isFinite(status.duration)
      ? status.duration
      : 0;

  const currentTime =
    Number.isFinite(status.currentTime)
      ? status.currentTime
      : 0;

  const progress =
    duration > 0
      ? Math.min(
          Math.max(currentTime / duration, 0),
          1
        ) * 100
      : 0;

  const buttonDisabled =
    disabled || !status.isLoaded;

  const playbackError =
    'error' in status &&
    typeof status.error === 'string'
      ? status.error
      : null;


  // ==================================================
  // INTERFACE
  // ==================================================

  return (

    <View style={styles.container}>

      <View style={styles.playerRow}>

        <Pressable
          onPress={() => void togglePlayback()}
          disabled={buttonDisabled}
          style={[
            styles.playButton,

            buttonDisabled &&
              styles.disabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel={
            status.playing
              ? 'Pause audio'
              : 'Play audio'
          }
        >

          {!status.isLoaded ? (

            <ActivityIndicator
              color={Palette.white}
              size="small"
            />

          ) : status.playing ? (

            <Pause
              size={24}
              color={Palette.white}
              fill={Palette.white}
            />

          ) : (

            <Play
              size={24}
              color={Palette.white}
              fill={Palette.white}
            />

          )}

        </Pressable>


        <View style={styles.details}>

          <View style={styles.titleRow}>

            <Volume2
              size={16}
              color={Palette.primaryDark}
            />

            <Text style={styles.title}>

              {audioKind === 'test_tone'
                ? 'परीक्षण अडियो'
                : 'AgroSense को आवाज'}

            </Text>

          </View>


          {/* PLAYBACK PROGRESS */}

          <View style={styles.progressTrack}>

            <View
              style={[
                styles.progressFill,
                {
                  width: `${progress}%`,
                },
              ]}
            />

          </View>


          <Text style={styles.duration}>

            {currentTime.toFixed(1)}
            {' / '}
            {duration.toFixed(1)}
            {' s'}

          </Text>

        </View>


        <Pressable
          onPress={() => void replayAudio()}
          disabled={buttonDisabled}
          style={[
            styles.replayButton,

            buttonDisabled &&
              styles.disabled,
          ]}
          accessibilityRole="button"
          accessibilityLabel="Replay audio"
        >

          <RotateCcw
            size={21}
            color={Palette.primaryDark}
          />

        </Pressable>

      </View>


      {audioKind === 'test_tone' && (

        <Text style={styles.notice}>

          यो परीक्षण ध्वनि हो।
          वास्तविक Kala आवाज पछि सक्रिय हुनेछ।

        </Text>

      )}


      {(error || playbackError) && (

        <Text style={styles.errorText}>

          {error || playbackError}

        </Text>

      )}

    </View>

  );

}


// ==================================================
// STYLES
// ==================================================

const styles = StyleSheet.create({

  container: {
    marginHorizontal: 12,
    marginBottom: 10,
    padding: 12,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    backgroundColor: '#F0FDF4',
    gap: 10,
  },

  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },

  playButton: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: Palette.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },

  details: {
    flex: 1,
    gap: 7,
  },

  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },

  title: {
    fontWeight: '700',
    fontSize: 14,
    color: Palette.primaryDark,
  },

  progressTrack: {
    height: 6,
    borderRadius: 3,
    backgroundColor: '#BBF7D0',
    overflow: 'hidden',
  },

  progressFill: {
    height: '100%',
    borderRadius: 3,
    backgroundColor: Palette.primary,
  },

  duration: {
    fontSize: 11,
    color: Palette.textSecondary,
  },

  replayButton: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },

  notice: {
    fontSize: 12,
    lineHeight: 19,
    color: Palette.textSecondary,
  },

  disabled: {
    opacity: 0.45,
  },

  errorText: {
    fontSize: 12,
    lineHeight: 19,
    color: Palette.error,
  },

});
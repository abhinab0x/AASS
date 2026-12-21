import {
    useEffect,
    useRef,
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
    useAudioRecorder,
    useAudioRecorderState,
    AudioModule,
    RecordingPresets,
    setAudioModeAsync,
} from 'expo-audio';

import { File } from 'expo-file-system';

import {
    Mic,
    Square,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';


// ==================================================
// CONSTANTS
// ==================================================

const MAX_RECORDING_SECONDS = 30;

const MAX_AUDIO_SIZE = 5 * 1024 * 1024;


// ==================================================
// TYPES
// ==================================================

type RecordingPhase =
    | 'idle'
    | 'starting'
    | 'recording'
    | 'finishing';

interface VoiceRecorderProps {

    disabled?: boolean;

    onActiveChange?: (active: boolean) => void;

    onRecorded?: (
        uri: string
    ) => void | Promise<void>;

}


// ==================================================
// TEMPORARY AUDIO CLEANUP
// ==================================================

function deleteRecording(uri: string) {

    try {

        if (Platform.OS === 'web') {

            if (uri.startsWith('blob:')) {
                URL.revokeObjectURL(uri);
            }

        } else {

            const file = new File(uri);

            if (file.exists) {
                file.delete();
            }

        }

    } catch {

        // Temporary cache cleanup is best effort.

    }

}


// ==================================================
// VOICE RECORDER
// ==================================================

export default function VoiceRecorder({
    disabled = false,
    onActiveChange,
    onRecorded,
}: VoiceRecorderProps) {

    const recorder =
        useAudioRecorder(
            RecordingPresets.HIGH_QUALITY
        );

    const recorderState =
        useAudioRecorderState(recorder, 200);

    const [phase, setPhase] =
        useState<RecordingPhase>('idle');

    const [error, setError] =
        useState<string | null>(null);

    const [message, setMessage] =
        useState<string | null>(null);

    const phaseRef =
        useRef<RecordingPhase>('idle');

    const timerRef =
        useRef<ReturnType<typeof setTimeout> | null>(
            null
        );

    const mountedRef =
        useRef(true);


    // ==================================================
    // CLEANUP
    // ==================================================

    useEffect(() => {

        mountedRef.current = true;

        return () => {

            mountedRef.current = false;

            if (timerRef.current) {

                clearTimeout(timerRef.current);

            }

            if (phaseRef.current !== 'idle') {

                void setAudioModeAsync({
                    allowsRecording: false,
                }).catch(() => { });

            }

        };

    }, []);


    // ==================================================
    // UPDATE RECORDING PHASE
    // ==================================================

    function updatePhase(value: RecordingPhase) {

        phaseRef.current = value;

        if (mountedRef.current) {

            setPhase(value);

            onActiveChange?.(value !== 'idle');

        }

    }


    // ==================================================
    // START RECORDING
    // ==================================================

    async function startRecording() {

        if (
            disabled ||
            phaseRef.current !== 'idle'
        ) {
            return;
        }

        updatePhase('starting');

        setError(null);
        setMessage(null);

        try {

            const permission =
                await AudioModule.requestRecordingPermissionsAsync();

            if (!mountedRef.current) {
                return;
            }

            if (!permission.granted) {

                throw new Error(
                    'माइक्रोफोन प्रयोग गर्ने अनुमति दिनुहोस्।'
                );

            }

            await setAudioModeAsync({
                allowsRecording: true,
                playsInSilentMode: true,
            });

            if (!mountedRef.current) {
                return;
            }


            // Choose a supported web audio format

            if (Platform.OS === 'web') {

                if (typeof MediaRecorder === 'undefined') {

                    throw new Error(
                        'This browser does not support audio recording.'
                    );

                }

                const mimeType = [
                    'audio/webm',
                    'audio/mp4',
                    'audio/ogg',
                ].find((type) =>
                    MediaRecorder.isTypeSupported(type)
                );

                if (!mimeType) {

                    throw new Error(
                        'No supported recording format was found.'
                    );

                }

                await recorder.prepareToRecordAsync({
                    web: {
                        mimeType,
                        bitsPerSecond: 128000,
                    },
                });

            } else {

                await recorder.prepareToRecordAsync();

            }

            if (!mountedRef.current) {
                return;
            }

            recorder.record();

            updatePhase('recording');


            // Automatically stop after 30 seconds

            timerRef.current = setTimeout(() => {

                void stopRecording();

            }, MAX_RECORDING_SECONDS * 1000);

        } catch (err) {

            await recorder.stop().catch(() => { });

            await setAudioModeAsync({
                allowsRecording: false,
            }).catch(() => { });

            if (mountedRef.current) {

                setError(
                    err instanceof Error
                        ? err.message
                        : 'रेकर्डिङ सुरु हुन सकेन।'
                );

            }

            updatePhase('idle');

        }

    }


    // ==================================================
    // STOP RECORDING
    // ==================================================

    async function stopRecording() {

        if (phaseRef.current !== 'recording') {
            return;
        }

        updatePhase('finishing');

        if (timerRef.current) {

            clearTimeout(timerRef.current);
            timerRef.current = null;

        }

        let uri: string | null = null;

        try {

            await recorder.stop();

            uri = recorder.uri;

            await setAudioModeAsync({
                allowsRecording: false,
                playsInSilentMode: true,
            });

            if (!uri) {

                throw new Error(
                    'रेकर्ड गरिएको अडियो फेला परेन।'
                );

            }

            let fileSize: number;

            if (Platform.OS === 'web') {

                const response = await fetch(uri);
                const blob = await response.blob();

                fileSize = blob.size;

            } else {

                const file = new File(uri);
                fileSize = file.size;

            }

            if (fileSize === 0) {

                throw new Error(
                    'रेकर्डिङ खाली छ। फेरि प्रयास गर्नुहोस्।'
                );

            }

            if (fileSize > MAX_AUDIO_SIZE) {

                throw new Error(
                    'Audio must not exceed 5 MB.'
                );

            }

            if (!mountedRef.current) {
                return;
            }

            await onRecorded?.(uri);

            if (mountedRef.current && !onRecorded) {

                setMessage('रेकर्डिङ सफल भयो।');

            }

        } catch (err) {

            if (mountedRef.current) {

                setError(
                    err instanceof Error
                        ? err.message
                        : 'रेकर्डिङ पूरा हुन सकेन।'
                );

            }

        } finally {

            await setAudioModeAsync({
                allowsRecording: false,
            }).catch(() => { });

            if (uri) {
                deleteRecording(uri);
            }

            updatePhase('idle');

        }

    }


    // ==================================================
    // RECORDING TIMER
    // ==================================================
    const seconds = Math.floor(
        recorderState.durationMillis / 1000
    );

    const minutesText = String(
        Math.floor(seconds / 60)
    ).padStart(2, '0');

    const secondsText = String(
        seconds % 60
    ).padStart(2, '0');

    const timer =
        minutesText + ':' + secondsText;

    const isRecording =
        phase === 'recording';

    const isProcessing =
        phase === 'starting' ||
        phase === 'finishing';

    const buttonDisabled =
        isProcessing ||
        (disabled && !isRecording);


    // ==================================================
    // INTERFACE
    // ==================================================

    return (

        <View style={styles.container}>

            <View style={styles.recordingRow}>

                <Pressable
                    disabled={buttonDisabled}
                    onPress={() => {

                        if (isRecording) {

                            void stopRecording();

                        } else {

                            void startRecording();

                        }

                    }}
                    accessibilityRole="button"
                    accessibilityLabel={
                        isRecording
                            ? 'Stop recording'
                            : 'Start recording'
                    }
                    style={[
                        styles.micButton,

                        isRecording &&
                        styles.activeMicButton,

                        buttonDisabled &&
                        styles.disabled,
                    ]}
                >

                    {isProcessing ? (

                        <ActivityIndicator
                            size="small"
                            color={Palette.white}
                        />

                    ) : isRecording ? (

                        <Square
                            size={22}
                            color={Palette.white}
                            fill={Palette.white}
                        />

                    ) : (

                        <Mic
                            size={26}
                            color={Palette.white}
                        />

                    )}

                </Pressable>

                <View style={styles.details}>

                    <Text
                        style={[
                            styles.label,

                            isRecording &&
                            styles.recordingLabel,
                        ]}
                    >

                        {phase === 'starting'
                            ? 'माइक्रोफोन तयार हुँदैछ...'
                            : phase === 'finishing'
                                ? 'कृपया पर्खनुहोस्...'
                                : isRecording
                                    ? 'रेकर्डिङ हुँदैछ · ' + timer
                                    : 'बोल्न थिच्नुहोस्'}

                    </Text>

                    <Text style={styles.hint}>

                        {isRecording
                            ? 'रोक्न फेरि थिच्नुहोस्।'
                            : 'नेपालीमा आफ्नो प्रश्न बोल्नुहोस्।'}

                    </Text>

                </View>

            </View>

            {message && (

                <Text style={styles.successText}>
                    {message}
                </Text>

            )}

            {error && (

                <Text style={styles.errorText}>
                    {error}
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
        backgroundColor: '#F0FDF4',
        padding: 12,
        marginHorizontal: 12,
        marginBottom: 10,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: '#BBF7D0',
        gap: 10,
    },

    recordingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },

    micButton: {
        width: 58,
        height: 58,
        borderRadius: 29,
        backgroundColor: Palette.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },

    activeMicButton: {
        backgroundColor: Palette.error,
    },

    details: {
        flex: 1,
        gap: 4,
    },

    label: {
        fontSize: 15,
        fontWeight: '700',
        color: Palette.primaryDark,
    },

    recordingLabel: {
        color: Palette.error,
    },

    hint: {
        fontSize: 12,
        lineHeight: 19,
        color: Palette.textSecondary,
    },

    successText: {
        fontSize: 12,
        color: Palette.primaryDark,
        fontWeight: '600',
    },

    errorText: {
        fontSize: 13,
        color: Palette.error,
        lineHeight: 20,
    },

    disabled: {
        opacity: 0.5,
    },

});
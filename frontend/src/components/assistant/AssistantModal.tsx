import {
    useEffect,
    useRef,
    useState,
    type ComponentRef,
} from 'react';

import {
    ActivityIndicator,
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
    ArrowLeft,
    Sprout,
    Send,
    RotateCcw,
} from 'lucide-react-native';

import { Palette } from '@/constants/design';

import {
    assistantService,
    type ChatMessage,
    type VoiceResponse,
} from '@/services/assistant.service';

import { createVoiceFormData } from '@/utils/voice-upload';
import { getApiError } from '@/utils/api-error';
import VoiceRecorder from '@/components/assistant/VoiceRecorder';
import AudioReplyPlayer from '@/components/assistant/AudioReplyPlayer';


// ==================================================
// PROPS
// ==================================================

interface AssistantModalProps {
    visible: boolean;
    onClose: () => void;
}


// ==================================================
// ASSISTANT MODAL
// ==================================================

export default function AssistantModal({
    visible,
    onClose,
}: AssistantModalProps) {

    if (!visible) {
        return null;
    }

    return (
        <AssistantContent onClose={onClose} />
    );
}


// ==================================================
// ASSISTANT CONTENT
// ==================================================

function AssistantContent({
    onClose,
}: {
    onClose: () => void;
}) {

    const [history, setHistory] =
        useState<ChatMessage[]>([]);

    const [question, setQuestion] =
        useState('');

    const [loading, setLoading] =
        useState(true);

    const [busy, setBusy] =
        useState(false);

    const [voiceActive, setVoiceActive] =
        useState(false);

    const [voiceReply, setVoiceReply] =
        useState<VoiceResponse | null>(null);

    const [recorderKey, setRecorderKey] =
        useState(0);

    const [ready, setReady] =
        useState(false);

    const [error, setError] =
        useState<string | null>(null);

    const [mode, setMode] =
        useState<'mock' | 'real' | null>(null);

    const [confirmReset, setConfirmReset] =
        useState(false);

    const [reloadKey, setReloadKey] =
        useState(0);

    const scrollRef =
        useRef<ComponentRef<typeof ScrollView>>(null);

    const requestInProgress =
        useRef(false);


    // ==================================================
    // LOAD EXISTING CONVERSATION
    // ==================================================

    useEffect(() => {

        let active = true;

        async function loadConversation() {

            try {

                const [conversation, health] =
                    await Promise.all([
                        assistantService.getConversation(),
                        assistantService.getHealth(),
                    ]);

                if (!active) return;

                setHistory(conversation.history);
                setMode(health.ai_mode);
                setReady(health.ai_connected);
                setError(null);

            } catch (err) {

                if (!active) return;

                setError(getApiError(err));
                setReady(false);

            } finally {

                if (active) {
                    setLoading(false);
                }

            }
        }

        void loadConversation();

        return () => {
            active = false;
        };

    }, [reloadKey]);


    // ==================================================
    // RELOAD CONVERSATION
    // ==================================================

    function reloadConversation() {

        if (busy || loading) return;

        setLoading(true);
        setReady(false);
        setError(null);

        setReloadKey(value => value + 1);

    }


    // ==================================================
    // SEND QUESTION
    // ==================================================

    async function sendQuestion() {

        const message = question.trim();

        if (
            !message ||
            !ready ||
            busy ||
            loading ||
            voiceActive ||
            requestInProgress.current
        ) {
            return;
        }

        requestInProgress.current = true;

        setBusy(true);
        setError(null);
        setVoiceReply(null);

        try {

            const response =
                await assistantService.chat(message);

            setHistory(response.conversation.history);

            setQuestion('');
            setVoiceReply(null);

            if (response.mode === 'mock') {
                setMode('mock');
            } else if (response.mode === 'ai') {
                setMode('real');
            }

        } catch (err) {

            setError(
                getApiError(err) +
                ' Reload the conversation before trying again.'
            );

            setReady(false);

        } finally {

            requestInProgress.current = false;
            setBusy(false);

        }

    }


    // ==================================================
    // SEND VOICE QUESTION
    // ==================================================


    function handleVoiceActiveChange(active: boolean) {

        setVoiceActive(active);

        if (active) {
            setVoiceReply(null);
        }

    }


    async function sendVoiceQuestion(uri: string) {

        if (
            !ready ||
            busy ||
            loading ||
            requestInProgress.current
        ) {
            return;
        }

        requestInProgress.current = true;

        setBusy(true);
        setError(null);
        setVoiceReply(null);

        try {

            const formData =
                await createVoiceFormData(uri);

            const response =
                await assistantService.voice(formData);

            setHistory(
                response.conversation.history
            );

            setVoiceReply(response);

            if (response.mode === 'mock') {

                setMode('mock');

            } else if (response.mode === 'ai') {

                setMode('real');

            }

        } catch (err) {

            setError(
                getApiError(err) +
                ' Reload the conversation before trying again.'
            );

            setReady(false);

        } finally {

            requestInProgress.current = false;

            setBusy(false);

        }

    }


    // ==================================================
    // RESET CONVERSATION
    // ==================================================

    async function resetConversation() {

        if (
            busy ||
            loading ||
            voiceActive ||
            requestInProgress.current
        ) {
            return;
        }

        requestInProgress.current = true;

        setConfirmReset(false);
        setBusy(true);
        setError(null);

        try {

            const conversation =
                await assistantService.resetConversation();

            // Clear conversation history
            setHistory(conversation.history);

            // Clear the typed question
            setQuestion('');

            // Remove the previous audio player
            setVoiceReply(null);

            // Reset the microphone component
            setRecorderKey(value => value + 1);

        } catch (err) {

            setError(getApiError(err));
            setReady(false);

        } finally {

            requestInProgress.current = false;
            setBusy(false);

        }

    }


    const canSend =
        ready &&
        !busy &&
        !loading &&
        !voiceActive &&
        question.trim().length > 0;


    // ==================================================
    // INTERFACE
    // ==================================================

    return (

        <Modal
            visible
            animationType="slide"
            presentationStyle="fullScreen"
            onRequestClose={() => {
                if (!voiceActive) {
                    onClose();
                }
            }}
        >

            <SafeAreaView style={styles.container}>

                {/* HEADER */}

                <View style={styles.header}>

                    <Pressable
                        onPress={onClose}
                        disabled={voiceActive}
                        style={styles.headerButton}
                        accessibilityRole="button"
                        accessibilityLabel="Close assistant"
                    >
                        <ArrowLeft
                            size={24}
                            color={Palette.white}
                        />
                    </Pressable>

                    <View style={styles.headerDetails}>

                        <Text style={styles.headerTitle}>
                            AgroSense AI
                        </Text>

                        <Text style={styles.headerSubtitle}>
                            तपाईंको डिजिटल कृषि सहायक
                        </Text>

                    </View>

                    <Pressable
                        onPress={() => setConfirmReset(true)}
                        disabled={busy || loading || !ready || voiceActive}
                        style={[
                            styles.headerButton,
                            (busy || loading || !ready) &&
                            styles.disabled,
                        ]}
                        accessibilityRole="button"
                        accessibilityLabel="Start new conversation"
                    >
                        <RotateCcw
                            size={22}
                            color={Palette.white}
                        />
                    </Pressable>

                </View>


                {/* MAIN CONTENT */}

                <KeyboardAvoidingView
                    style={styles.body}
                    behavior={
                        Platform.OS === 'ios'
                            ? 'padding'
                            : undefined
                    }
                >

                    <View style={styles.content}>


                        {/* SERVICE STATUS */}

                        <View style={styles.statusBar}>

                            <View
                                style={[
                                    styles.statusDot,
                                    {
                                        backgroundColor: ready
                                            ? Palette.success
                                            : Palette.warning,
                                    },
                                ]}
                            />

                            <Text style={styles.statusText}>

                                {loading
                                    ? 'जडान हुँदैछ...'
                                    : !ready
                                        ? 'सेवा जडान भएको छैन'
                                        : mode === 'mock'
                                            ? 'परीक्षण मोड'
                                            : 'AI सहायक तयार छ'}

                            </Text>

                        </View>


                        {/* MOCK MODE NOTICE */}

                        {mode === 'mock' && (

                            <View style={styles.mockNotice}>

                                <Text style={styles.mockNoticeText}>
                                    यो परीक्षण मोड हो। वास्तविक AI उत्तर
                                    अहिले सक्रिय छैन।
                                </Text>

                            </View>

                        )}


                        {/* CONVERSATION RESET CONFIRMATION */}

                        {confirmReset && (

                            <View style={styles.confirmBox}>

                                <Text style={styles.confirmTitle}>
                                    नयाँ कुराकानी सुरु गर्ने?
                                </Text>

                                <Text style={styles.confirmText}>
                                    अघिल्लो कुराकानी र सम्झिएको नाम
                                    हटाइनेछ।
                                </Text>

                                <View style={styles.confirmActions}>

                                    <Pressable
                                        onPress={() => setConfirmReset(false)}
                                        style={styles.cancelButton}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.cancelText}>
                                            रद्द गर्नुहोस्
                                        </Text>
                                    </Pressable>

                                    <Pressable
                                        onPress={() => void resetConversation()}
                                        style={styles.resetButton}
                                        accessibilityRole="button"
                                    >
                                        <Text style={styles.resetText}>
                                            नयाँ कुराकानी
                                        </Text>
                                    </Pressable>

                                </View>

                            </View>

                        )}


                        {/* CHAT MESSAGES */}

                        <ScrollView
                            ref={scrollRef}
                            style={styles.chatArea}
                            contentContainerStyle={styles.chatContent}
                            keyboardShouldPersistTaps="handled"
                            onContentSizeChange={() =>
                                scrollRef.current?.scrollToEnd({
                                    animated: true,
                                })
                            }
                            onLayout={() =>
                                scrollRef.current?.scrollToEnd({
                                    animated: false,
                                })
                            }
                        >

                            {loading && (

                                <ActivityIndicator
                                    size="large"
                                    color={Palette.primary}
                                    style={styles.loader}
                                />

                            )}


                            {/* WELCOME SCREEN */}

                            {!loading && history.length === 0 && (

                                <View style={styles.welcome}>

                                    <View style={styles.welcomeIcon}>

                                        <Sprout
                                            size={42}
                                            color={Palette.primary}
                                        />

                                    </View>

                                    <Text style={styles.welcomeTitle}>
                                        नमस्ते! 🙏
                                    </Text>

                                    <Text style={styles.welcomeText}>
                                        म AgroSense हुँ।
                                        आज म तपाईंलाई कसरी सहयोग गर्न सक्छु?
                                    </Text>

                                    <Text style={styles.welcomeHint}>
                                        नेपाली भाषामा आफ्नो प्रश्न सोध्नुहोस्।
                                    </Text>

                                </View>

                            )}


                            {/* MESSAGE BUBBLES */}

                            {history.map((message, index) => {

                                const isUser =
                                    message.role === 'user';

                                return (

                                    <View
                                        key={`${index}-${message.role}`}
                                        style={[
                                            styles.messageRow,
                                            isUser
                                                ? styles.userRow
                                                : styles.assistantRow,
                                        ]}
                                    >

                                        {!isUser && (

                                            <View style={styles.messageAvatar}>

                                                <Sprout
                                                    size={19}
                                                    color={Palette.primary}
                                                />

                                            </View>

                                        )}

                                        <View
                                            style={[
                                                styles.messageBubble,
                                                isUser
                                                    ? styles.userBubble
                                                    : styles.assistantBubble,
                                            ]}
                                        >

                                            <Text
                                                selectable
                                                style={[
                                                    styles.messageText,
                                                    isUser
                                                        ? styles.userText
                                                        : styles.assistantText,
                                                ]}
                                            >
                                                {message.content}
                                            </Text>

                                        </View>

                                    </View>

                                );

                            })}


                            {/* THINKING INDICATOR */}

                            {busy && (

                                <View style={styles.thinkingRow}>

                                    <ActivityIndicator
                                        size="small"
                                        color={Palette.primary}
                                    />

                                    <Text style={styles.thinkingText}>
                                        कृपया पर्खनुहोस्...
                                    </Text>

                                </View>

                            )}

                        </ScrollView>


                        {/* ERROR HANDLING */}

                        {error && (

                            <View style={styles.errorBox}>

                                <Text style={styles.errorText}>
                                    {error}
                                </Text>

                                <Pressable
                                    onPress={reloadConversation}
                                    disabled={busy || loading}
                                    accessibilityRole="button"
                                >

                                    <Text style={styles.retryText}>
                                        पुनः जडान गर्नुहोस्
                                    </Text>

                                </Pressable>

                            </View>

                        )}
                        {/* VOICE RECORDER */}

                        <VoiceRecorder
                            key={recorderKey}
                            disabled={
                                busy ||
                                loading ||
                                !ready ||
                                confirmReset
                            }
                            onActiveChange={handleVoiceActiveChange}
                            onRecorded={sendVoiceQuestion}
                        />

                        {voiceReply?.audio_base64 && (

                            <AudioReplyPlayer
                                audioBase64={voiceReply.audio_base64}
                                audioKind={voiceReply.audio_kind}
                                disabled={
                                    busy ||
                                    loading ||
                                    voiceActive
                                }
                            />

                        )}

                        {voiceReply?.audio_failed && (

                            <View style={styles.mockNotice}>

                                <Text style={styles.mockNoticeText}>
                                    अडियो तयार हुन सकेन।
                                    लिखित उत्तर हेर्नुहोस्।
                                </Text>

                            </View>

                        )}


                        {/* QUESTION INPUT */}

                        <View style={styles.inputContainer}>

                            <TextInput
                                style={styles.input}
                                value={question}
                                onChangeText={setQuestion}
                                placeholder="आफ्नो प्रश्न लेख्नुहोस्..."
                                placeholderTextColor={Palette.textMuted}
                                editable={!busy && ready && !voiceActive}
                                maxLength={1000}
                                multiline
                                accessibilityLabel="Your question"
                            />

                            <Pressable
                                onPress={() => void sendQuestion()}
                                disabled={!canSend}
                                style={[
                                    styles.sendButton,
                                    !canSend && styles.disabled,
                                ]}
                                accessibilityRole="button"
                                accessibilityLabel="Send question"
                            >

                                {busy ? (

                                    <ActivityIndicator
                                        size="small"
                                        color={Palette.white}
                                    />

                                ) : (

                                    <Send
                                        size={22}
                                        color={Palette.white}
                                    />

                                )}

                            </Pressable>

                        </View>

                    </View>

                </KeyboardAvoidingView>

            </SafeAreaView>

        </Modal>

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

    header: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#123D29',
        paddingHorizontal: 14,
        paddingVertical: 16,
        gap: 12,
    },

    headerButton: {
        width: 44,
        height: 44,
        borderRadius: 14,
        backgroundColor: '#20543B',
        alignItems: 'center',
        justifyContent: 'center',
    },

    headerDetails: {
        flex: 1,
    },

    headerTitle: {
        fontSize: 21,
        fontWeight: '800',
        color: Palette.white,
    },

    headerSubtitle: {
        fontSize: 12,
        color: '#BBF7D0',
        marginTop: 3,
    },

    body: {
        flex: 1,
        backgroundColor: '#F5F7F4',
    },

    content: {
        flex: 1,
        width: '100%',
        maxWidth: 850,
        alignSelf: 'center',
    },

    statusBar: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 12,
        gap: 7,
        borderBottomWidth: 1,
        borderBottomColor: Palette.border,
    },

    statusDot: {
        width: 8,
        height: 8,
        borderRadius: 4,
    },

    statusText: {
        fontSize: 12,
        color: Palette.textSecondary,
        fontWeight: '600',
    },

    mockNotice: {
        backgroundColor: '#FEF3C7',
        padding: 10,
    },

    mockNoticeText: {
        fontSize: 12,
        color: '#92400E',
        textAlign: 'center',
        lineHeight: 19,
    },

    chatArea: {
        flex: 1,
    },

    chatContent: {
        flexGrow: 1,
        padding: 16,
        gap: 16,
    },

    loader: {
        marginTop: 40,
    },

    welcome: {
        alignItems: 'center',
        paddingVertical: 45,
        paddingHorizontal: 15,
        gap: 13,
    },

    welcomeIcon: {
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: Palette.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },

    welcomeTitle: {
        fontSize: 27,
        color: Palette.primaryDark,
        fontWeight: '800',
    },

    welcomeText: {
        textAlign: 'center',
        fontSize: 16,
        lineHeight: 25,
        color: Palette.text,
    },

    welcomeHint: {
        textAlign: 'center',
        fontSize: 13,
        color: Palette.textSecondary,
    },

    messageRow: {
        flexDirection: 'row',
        alignItems: 'flex-start',
        gap: 8,
    },

    userRow: {
        justifyContent: 'flex-end',
    },

    assistantRow: {
        justifyContent: 'flex-start',
    },

    messageAvatar: {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: Palette.primaryLight,
        alignItems: 'center',
        justifyContent: 'center',
    },

    messageBubble: {
        maxWidth: '83%',
        borderRadius: 18,
        paddingHorizontal: 15,
        paddingVertical: 12,
    },

    userBubble: {
        backgroundColor: Palette.primary,
        borderBottomRightRadius: 4,
    },

    assistantBubble: {
        backgroundColor: Palette.white,
        borderWidth: 1,
        borderColor: Palette.border,
        borderTopLeftRadius: 4,
    },

    messageText: {
        fontSize: 15,
        lineHeight: 25,
    },

    userText: {
        color: Palette.white,
    },

    assistantText: {
        color: Palette.text,
    },

    thinkingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        padding: 12,
    },

    thinkingText: {
        fontSize: 13,
        color: Palette.textSecondary,
    },

    inputContainer: {
        flexDirection: 'row',
        alignItems: 'flex-end',
        backgroundColor: Palette.white,
        borderTopWidth: 1,
        borderTopColor: Palette.border,
        padding: 12,
        gap: 10,
    },

    input: {
        flex: 1,
        minHeight: 48,
        maxHeight: 120,
        borderWidth: 1,
        borderColor: Palette.border,
        backgroundColor: '#F8FAF9',
        borderRadius: 16,
        paddingHorizontal: 15,
        paddingVertical: 12,
        fontSize: 16,
        color: Palette.text,
        textAlignVertical: 'top',
    },

    sendButton: {
        width: 48,
        height: 48,
        borderRadius: 16,
        backgroundColor: Palette.primary,
        alignItems: 'center',
        justifyContent: 'center',
    },

    disabled: {
        opacity: 0.45,
    },

    errorBox: {
        backgroundColor: '#FEE2E2',
        marginHorizontal: 12,
        marginBottom: 8,
        padding: 12,
        borderRadius: 12,
        gap: 10,
    },

    errorText: {
        color: '#991B1B',
        fontSize: 13,
        lineHeight: 20,
    },

    retryText: {
        color: '#991B1B',
        fontWeight: '800',
        fontSize: 13,
    },

    confirmBox: {
        backgroundColor: Palette.white,
        margin: 12,
        padding: 16,
        borderRadius: 16,
        borderWidth: 1,
        borderColor: Palette.border,
        gap: 10,
    },

    confirmTitle: {
        fontWeight: '800',
        fontSize: 16,
        color: Palette.text,
    },

    confirmText: {
        fontSize: 13,
        lineHeight: 21,
        color: Palette.textSecondary,
    },

    confirmActions: {
        flexDirection: 'row',
        justifyContent: 'flex-end',
        flexWrap: 'wrap',
        gap: 10,
    },

    cancelButton: {
        padding: 11,
        borderRadius: 10,
        backgroundColor: '#F3F4F6',
    },

    cancelText: {
        fontWeight: '600',
        color: Palette.text,
    },

    resetButton: {
        padding: 11,
        borderRadius: 10,
        backgroundColor: Palette.primary,
    },

    resetText: {
        fontWeight: '600',
        color: Palette.white,
    },

});
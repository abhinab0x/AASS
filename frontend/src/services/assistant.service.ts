import { protectedClient } from '@/services/api/protected-client';


// ==================================================
// CONVERSATION TYPES
// ==================================================

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ConversationState {
  name: string | null;
  history: ChatMessage[];
}

export interface ChatResponse {
  question: string;
  answer: string;
  mode: 'mock' | 'ai' | 'identity';
  conversation: ConversationState;
}


// ==================================================
// VOICE RESPONSE
// ==================================================

export interface VoiceResponse extends ChatResponse {

  transcription_mode: 'mock' | 'whisper';

  audio_base64: string | null;

  audio_mime_type: 'audio/wav' | null;

  audio_kind: 'test_tone' | 'speech' | null;

  audio_failed: boolean;

}


// ==================================================
// SERVICE HEALTH
// ==================================================

export interface AssistantHealth {
  status: string;
  service: string;
  ai_connected: boolean;
  ai_mode: 'mock' | 'real';
  models_loaded: boolean;
}


// ==================================================
// ASSISTANT API SERVICE
// ==================================================

export const assistantService = {

  // Check AI service connection

  async getHealth(): Promise<AssistantHealth> {

    const response =
      await protectedClient.get<AssistantHealth>(
        '/assistant/health/'
      );

    return response.data;
  },


  // Retrieve saved conversation

  async getConversation(): Promise<ConversationState> {

    const response =
      await protectedClient.get<ConversationState>(
        '/assistant/conversation/'
      );

    return response.data;
  },


  // Send a text question

  async chat(question: string): Promise<ChatResponse> {

    const response =
      await protectedClient.post<ChatResponse>(
        '/assistant/chat/',
        {
          question: question.trim(),
        },
        {
          timeout: 135000,
        }
      );

    return response.data;
  },


  // Send a recorded voice question

  async voice(formData: FormData): Promise<VoiceResponse> {

    const response =
      await protectedClient.post<VoiceResponse>(
        '/assistant/voice/',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          timeout: 135000,
        }
      );

    return response.data;
  },


  // Reset conversation

  async resetConversation(): Promise<ConversationState> {

    const response =
      await protectedClient.post<ConversationState>(
        '/assistant/conversation/reset/',
        {}
      );

    return response.data;
  },

};
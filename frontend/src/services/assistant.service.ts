import { protectedClient } from '@/services/api/protected-client';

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

export interface AssistantHealth {
  status: string;
  service: string;
  ai_connected: boolean;
  ai_mode: 'mock' | 'real';
  models_loaded: boolean;
}

export const assistantService = {

  async getHealth(): Promise<AssistantHealth> {
    const response = await protectedClient.get<AssistantHealth>(
      '/assistant/health/'
    );

    return response.data;
  },

  async getConversation(): Promise<ConversationState> {
    const response = await protectedClient.get<ConversationState>(
      '/assistant/conversation/'
    );

    return response.data;
  },

  async chat(question: string): Promise<ChatResponse> {
    const response = await protectedClient.post<ChatResponse>(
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

  async resetConversation(): Promise<ConversationState> {
    const response = await protectedClient.post<ConversationState>(
      '/assistant/conversation/reset/',
      {}
    );

    return response.data;
  },

};
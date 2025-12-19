export type MessageSender = 'user' | 'bot';

export interface ChatMessage {
  id?: string;
  text: string;
  sender: MessageSender;
  timestamp: Date;
  parsed?: ParsedIntent; // Only for user messages that were successfully parsed
}

export interface ParsedIntent {
  action: 'sale' | 'restock' | 'query' | 'unknown';
  productName?: string;
  quantity?: number;
  language: 'en' | 'sn' | 'nd';
  confidence: number;
}

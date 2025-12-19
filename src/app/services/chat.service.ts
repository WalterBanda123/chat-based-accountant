import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ChatMessage, ParsedIntent } from '../models';
import { AiParserService } from './ai-parser.service';
import { InventoryService } from './inventory.service';

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private aiParser = inject(AiParserService);
  private inventory = inject(InventoryService);

  messages = signal<ChatMessage[]>([
    {
      text: "Mhoro! I'm your inventory assistant. Tell me about your sales or restocks in English, Shona, or Ndebele. For example: \"Ndetengesa 2 mabhodhoro edovi\" or \"I sold 3 loaves of bread\"",
      sender: 'bot',
      timestamp: new Date(),
    },
  ]);

  isProcessing = signal(false);

  async sendMessage(text: string): Promise<void> {
    if (!text.trim()) return;

    // Add user message
    const userMessage: ChatMessage = {
      text,
      sender: 'user',
      timestamp: new Date(),
    };
    this.messages.update((msgs) => [...msgs, userMessage]);
    this.isProcessing.set(true);

    try {
      // Parse the message with AI
      const intent = await this.aiParser.parseMessage(text);
      userMessage.parsed = intent;

      let success = false;
      let responseText = '';

      if (intent.action === 'sale' || intent.action === 'restock') {
        // Try to find the product
        const product = await firstValueFrom(
          this.inventory.findProductByNameOrAlias(intent.productName || '')
        );

        if (product && product.id) {
          // Product exists, record the transaction
          if (intent.action === 'sale') {
            await this.inventory.recordSale(
              product.id,
              product.name,
              intent.quantity || 0,
              text,
              intent.language
            );
          } else {
            await this.inventory.recordRestock(
              product.id,
              product.name,
              intent.quantity || 0,
              text,
              intent.language
            );
          }
          success = true;
          responseText = this.aiParser.generateResponse(intent, true);
        } else if (intent.productName) {
          // Product doesn't exist, create it
          const newProductId = await this.inventory.addProduct({
            name: intent.productName,
            quantity: intent.action === 'restock' ? intent.quantity || 0 : 0,
            unit: 'units',
            aliases: [],
            createdAt: new Date(),
            updatedAt: new Date(),
          });

          if (intent.action === 'sale') {
            await this.inventory.recordSale(
              newProductId,
              intent.productName,
              intent.quantity || 0,
              text,
              intent.language
            );
          } else {
            await this.inventory.addTransaction({
              type: 'restock',
              productId: newProductId,
              productName: intent.productName,
              quantity: intent.quantity || 0,
              originalMessage: text,
              language: intent.language,
              timestamp: new Date(),
            });
          }
          success = true;
          responseText = this.aiParser.generateResponse(intent, true);
          responseText += ` (New product "${intent.productName}" added)`;
        } else {
          responseText = this.aiParser.generateResponse(intent, false);
        }
      } else if (intent.action === 'query') {
        const product = await firstValueFrom(
          this.inventory.findProductByNameOrAlias(intent.productName || '')
        );
        if (product) {
          responseText = `You have ${product.quantity} ${product.unit} of ${product.name} in stock.`;
        } else {
          responseText = `I couldn't find "${intent.productName}" in your inventory.`;
        }
        success = true;
      } else {
        responseText = this.aiParser.generateResponse(intent, false);
      }

      // Add bot response
      const botMessage: ChatMessage = {
        text: responseText,
        sender: 'bot',
        timestamp: new Date(),
      };
      this.messages.update((msgs) => [...msgs, botMessage]);
    } catch (error) {
      console.error('Error processing message:', error);
      const errorMessage: ChatMessage = {
        text: 'Sorry, something went wrong. Please try again.',
        sender: 'bot',
        timestamp: new Date(),
      };
      this.messages.update((msgs) => [...msgs, errorMessage]);
    } finally {
      this.isProcessing.set(false);
    }
  }

  clearMessages(): void {
    this.messages.set([
      {
        text: "Mhoro! I'm your inventory assistant. Tell me about your sales or restocks.",
        sender: 'bot',
        timestamp: new Date(),
      },
    ]);
  }
}

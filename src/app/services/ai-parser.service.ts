import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { ParsedIntent } from '../models';
import { environment } from '../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AiParserService {
  private http = inject(HttpClient);
  private readonly GEMINI_API_URL =
    'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent';

  private readonly SYSTEM_PROMPT = `You are an inventory management assistant that parses natural language messages about sales and restocking.

SUPPORTED LANGUAGES:
- English (en)
- Shona (sn): "Ndetengesa" = I sold, "Ndatenga" = I bought/restocked
- Ndebele (nd): "Ndithengise" = I sold, "Ngithenga" = I bought/restocked

COMMON PRODUCT ALIASES:
- Peanut butter: dovi, ipinati bhata, peanut butter
- Bread: chingwa, isinkwa, bread, loaf/loaves
- Sugar: shuga, ushukela, sugar
- Cooking oil: mafuta, amafutha, oil
- Mealie meal: upfu, impuphu, mealie meal
- Rice: mupunga, ilayisi, rice
- Salt: munyu, itswayi, salt
- Milk: mukaka, ubisi, milk

TASK: Parse the user's message and extract:
1. action: "sale" (selling), "restock" (buying/receiving stock), "query" (asking about stock), or "unknown"
2. productName: The product mentioned (use English name if possible)
3. quantity: The number mentioned
4. language: "en", "sn", or "nd"
5. confidence: 0.0 to 1.0

EXAMPLES:
- "Ndetengesa 2 mabhodhoro edovi" → {"action":"sale","productName":"peanut butter","quantity":2,"language":"sn","confidence":0.95}
- "I sold 5 loaves of bread" → {"action":"sale","productName":"bread","quantity":5,"language":"en","confidence":0.98}
- "Ndatenga 20 loaves of bread" → {"action":"restock","productName":"bread","quantity":20,"language":"sn","confidence":0.95}
- "Ndithengise amabhodlela e-peanut butter amabili" → {"action":"sale","productName":"peanut butter","quantity":2,"language":"nd","confidence":0.9}
- "How much bread do I have?" → {"action":"query","productName":"bread","quantity":0,"language":"en","confidence":0.85}

IMPORTANT: Respond ONLY with valid JSON. No explanations.`;

  async parseMessage(message: string): Promise<ParsedIntent> {
    try {
      const response = await firstValueFrom(
        this.http.post<GeminiResponse>(
          `${this.GEMINI_API_URL}?key=${environment.geminiApiKey}`,
          {
            contents: [
              {
                parts: [
                  { text: this.SYSTEM_PROMPT },
                  { text: `Parse this message: "${message}"` },
                ],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              maxOutputTokens: 200,
            },
          }
        )
      );

      const text = response.candidates?.[0]?.content?.parts?.[0]?.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        return {
          action: parsed.action || 'unknown',
          productName: parsed.productName,
          quantity: parsed.quantity || 0,
          language: parsed.language || 'en',
          confidence: parsed.confidence || 0.5,
        };
      }
    } catch (error) {
      console.error('AI parsing error:', error);
    }

    return {
      action: 'unknown',
      language: 'en',
      confidence: 0,
    };
  }

  generateResponse(intent: ParsedIntent, success: boolean): string {
    const { action, productName, quantity, language } = intent;

    if (!success) {
      const errorMessages: Record<string, string> = {
        en: `Sorry, I couldn't process that. Please try again.`,
        sn: `Ndine urombo, handina kukwanisa kunzwisisa. Edza zvakare.`,
        nd: `Ngiyaxolisa, angizange ngikuzwisise. Zama futhi.`,
      };
      return errorMessages[language] || errorMessages['en'];
    }

    if (action === 'sale') {
      const messages: Record<string, string> = {
        en: `Recorded: Sold ${quantity} ${productName}`,
        sn: `Zvanyorwa: Watengesa ${quantity} ${productName}`,
        nd: `Kulotshiwe: Uthengise ${quantity} ${productName}`,
      };
      return messages[language] || messages['en'];
    }

    if (action === 'restock') {
      const messages: Record<string, string> = {
        en: `Recorded: Added ${quantity} ${productName} to stock`,
        sn: `Zvanyorwa: Wawedzera ${quantity} ${productName}`,
        nd: `Kulotshiwe: Wengeze ${quantity} ${productName}`,
      };
      return messages[language] || messages['en'];
    }

    if (action === 'query') {
      return `Let me check the stock for ${productName}...`;
    }

    return `I didn't understand that. Try saying something like "I sold 2 bottles of peanut butter" or "Ndetengesa 2 mabhodhoro edovi"`;
  }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
}

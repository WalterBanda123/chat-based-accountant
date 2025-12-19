export type TransactionType = 'sale' | 'restock';
export type Language = 'en' | 'sn' | 'nd'; // English, Shona, Ndebele

export interface Transaction {
  id?: string;
  type: TransactionType;
  productId: string;
  productName: string;
  quantity: number;
  originalMessage: string;
  language: Language;
  timestamp: Date;
}

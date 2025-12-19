export interface Product {
  id?: string;
  name: string;
  quantity: number;
  unit: string;
  aliases: string[]; // e.g., ['dovi', 'peanut butter', 'ipinati bhata']
  createdAt: Date;
  updatedAt: Date;
}

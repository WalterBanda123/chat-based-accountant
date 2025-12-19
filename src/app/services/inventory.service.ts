import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  Timestamp,
} from '@angular/fire/firestore';
import { Observable, map } from 'rxjs';
import { Product, Transaction, TransactionType } from '../models';
import { Query } from 'firebase/firestore';

@Injectable({
  providedIn: 'root',
})
export class InventoryService {
  private firestore: Firestore = inject(Firestore);


  getProducts(): Observable<Product[]> {
    const productsRef = collection(this.firestore, 'products');
    const q: Query = query(productsRef, orderBy('name'));
    return collectionData(q, { idField: 'id' }).pipe(
      map((products: Record<string, unknown>[]) =>
        products.map((p: Record<string, unknown>) => ({
          ...p,
          createdAt: (p['createdAt'] as Timestamp)?.toDate() || new Date(),
          updatedAt: (p['updatedAt'] as Timestamp)?.toDate() || new Date(),
        }))
      )
    ) as Observable<Product[]>;
  }

  async addProduct(product: Omit<Product, 'id'>): Promise<string> {
    const productsRef = collection(this.firestore, 'products');
    const docRef = await addDoc(productsRef, {
      ...product,
      createdAt: Timestamp.now(),
      updatedAt: Timestamp.now(),
    });
    return docRef.id;
  }

  async updateProductQuantity(
    productId: string,
    quantityChange: number,
    type: TransactionType
  ): Promise<void> {
    const productRef = doc(this.firestore, 'products', productId);
    const products = await this.getProductById(productId);
    if (products) {
      const newQuantity =
        type === 'sale'
          ? products.quantity - quantityChange
          : products.quantity + quantityChange;
      await updateDoc(productRef, {
        quantity: Math.max(0, newQuantity),
        updatedAt: Timestamp.now(),
      });
    }
  }

  private getProductById(productId: string): Promise<Product | null> {
    return new Promise((resolve) => {
      this.getProducts().subscribe((products) => {
        const product = products.find((p) => p.id === productId);
        resolve(product || null);
      });
    });
  }

  findProductByNameOrAlias(searchTerm: string): Observable<Product | undefined> {
    const normalizedSearch = searchTerm.toLowerCase().trim();
    return this.getProducts().pipe(
      map((products) =>
        products.find(
          (p) =>
            p.name.toLowerCase() === normalizedSearch ||
            p.aliases.some((alias) => alias.toLowerCase() === normalizedSearch)
        )
      )
    );
  }

  // Transactions
  getTransactions(): Observable<Transaction[]> {
    const transactionsRef = collection(this.firestore, 'transactions');
    const q = query(transactionsRef, orderBy('timestamp', 'desc'));
    return collectionData(q, { idField: 'id' }).pipe(
      map((transactions) =>
        transactions.map((t) => ({
          ...t,
          timestamp: (t['timestamp'] as Timestamp)?.toDate() || new Date(),
        }))
      )
    ) as Observable<Transaction[]>;
  }

  getTransactionsByDate(date: Date): Observable<Transaction[]> {
    const startOfDay = new Date(date);
    startOfDay.setHours(0, 0, 0, 0);
    const endOfDay = new Date(date);
    endOfDay.setHours(23, 59, 59, 999);

    const transactionsRef = collection(this.firestore, 'transactions');
    const q = query(
      transactionsRef,
      where('timestamp', '>=', Timestamp.fromDate(startOfDay)),
      where('timestamp', '<=', Timestamp.fromDate(endOfDay)),
      orderBy('timestamp', 'desc')
    );
    return collectionData(q, { idField: 'id' }).pipe(
      map((transactions) =>
        transactions.map((t) => ({
          ...t,
          timestamp: (t['timestamp'] as Timestamp)?.toDate() || new Date(),
        }))
      )
    ) as Observable<Transaction[]>;
  }

  async addTransaction(transaction: Omit<Transaction, 'id'>): Promise<string> {
    const transactionsRef = collection(this.firestore, 'transactions');
    const docRef = await addDoc(transactionsRef, {
      ...transaction,
      timestamp: Timestamp.fromDate(transaction.timestamp),
    });
    return docRef.id;
  }

  async recordSale(
    productId: string,
    productName: string,
    quantity: number,
    originalMessage: string,
    language: 'en' | 'sn' | 'nd'
  ): Promise<void> {
    await this.updateProductQuantity(productId, quantity, 'sale');
    await this.addTransaction({
      type: 'sale',
      productId,
      productName,
      quantity,
      originalMessage,
      language,
      timestamp: new Date(),
    });
  }

  async recordRestock(
    productId: string,
    productName: string,
    quantity: number,
    originalMessage: string,
    language: 'en' | 'sn' | 'nd'
  ): Promise<void> {
    await this.updateProductQuantity(productId, quantity, 'restock');
    await this.addTransaction({
      type: 'restock',
      productId,
      productName,
      quantity,
      originalMessage,
      language,
      timestamp: new Date(),
    });
  }
}

import { Component, inject, OnInit, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonItemGroup,
  IonItemDivider,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowDown, arrowUp, cart, cube, receiptOutline } from 'ionicons/icons';
import { InventoryService } from '../services';
import { Transaction } from '../models';

interface GroupedTransactions {
  date: string;
  dateLabel: string;
  transactions: Transaction[];
}

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [
    DatePipe,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonItemGroup,
    IonItemDivider,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
  ],
})
export class Tab2Page implements OnInit {
  private inventory = inject(InventoryService);

  transactions = signal<Transaction[]>([]);

  // Dummy transactions to show when no real data exists
  dummyTransactions: Transaction[] = [
    {
      id: 'demo-1',
      type: 'sale',
      productId: 'p1',
      productName: 'Bread',
      quantity: 3,
      originalMessage: 'sold 3 bread',
      language: 'en',
      timestamp: new Date(),
    },
    {
      id: 'demo-2',
      type: 'sale',
      productId: 'p2',
      productName: 'Cooking Oil',
      quantity: 2,
      originalMessage: 'sold 2 cooking oil',
      language: 'en',
      timestamp: new Date(Date.now() - 30 * 60000), // 30 mins ago
    },
    {
      id: 'demo-3',
      type: 'restock',
      productId: 'p1',
      productName: 'Bread',
      quantity: 20,
      originalMessage: 'restocked 20 bread',
      language: 'en',
      timestamp: new Date(Date.now() - 2 * 3600000), // 2 hours ago
    },
    {
      id: 'demo-4',
      type: 'sale',
      productId: 'p3',
      productName: 'Sugar',
      quantity: 5,
      originalMessage: 'ndetengesa 5 sugar',
      language: 'sn',
      timestamp: new Date(Date.now() - 24 * 3600000), // Yesterday
    },
    {
      id: 'demo-5',
      type: 'restock',
      productId: 'p2',
      productName: 'Cooking Oil',
      quantity: 12,
      originalMessage: 'restocked 12 oil bottles',
      language: 'en',
      timestamp: new Date(Date.now() - 24 * 3600000 - 3600000), // Yesterday
    },
    {
      id: 'demo-6',
      type: 'sale',
      productId: 'p4',
      productName: 'Peanut Butter',
      quantity: 4,
      originalMessage: 'sold 4 dovi',
      language: 'sn',
      timestamp: new Date(Date.now() - 2 * 24 * 3600000), // 2 days ago
    },
  ];

  groupedTransactions = computed<GroupedTransactions[]>(() => {
    let txns = this.transactions();

    // Show dummy data if no real transactions
    if (txns.length === 0) {
      txns = this.dummyTransactions;
    }

    const groups: Map<string, Transaction[]> = new Map();

    txns.forEach((txn) => {
      const dateKey = this.formatDateKey(txn.timestamp);
      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey)!.push(txn);
    });

    return Array.from(groups.entries()).map(([dateKey, txns]) => ({
      date: dateKey,
      dateLabel: this.formatDateLabel(new Date(dateKey)),
      transactions: txns.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime()),
    }));
  });

  // Check if showing dummy data
  isShowingDummy = computed(() => this.transactions().length === 0);

  constructor() {
    addIcons({ arrowDown, arrowUp, cart, cube, receiptOutline });
  }

  ngOnInit(): void {
    this.loadTransactions();
  }

  loadTransactions(): void {
    this.inventory.getTransactions().subscribe((txns) => {
      this.transactions.set(txns);
    });
  }

  handleRefresh(event: CustomEvent): void {
    this.loadTransactions();
    setTimeout(() => {
      (event.target as HTMLIonRefresherElement).complete();
    }, 500);
  }

  private formatDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private formatDateLabel(date: Date): string {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (this.formatDateKey(date) === this.formatDateKey(today)) {
      return 'Today';
    }
    if (this.formatDateKey(date) === this.formatDateKey(yesterday)) {
      return 'Yesterday';
    }

    return date.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'short',
      day: 'numeric',
    });
  }
}

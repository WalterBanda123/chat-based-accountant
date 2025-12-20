import { Component, inject, OnInit, computed, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonLabel,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonDatetime,
  IonModal,
  IonButton,
  IonButtons,
  IonChip,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  arrowDown,
  arrowUp,
  chevronDown,
  chevronForward,
  calendarOutline,
  closeCircle,
  receiptOutline
} from 'ionicons/icons';
import { InventoryService } from '../services';
import { Transaction } from '../models';

interface DailyLedger {
  date: string;
  dateLabel: string;
  isExpanded: boolean;
  transactions: Transaction[];
  summary: {
    salesCount: number;
    salesQuantity: number;
    restockCount: number;
    restockQuantity: number;
    totalTransactions: number;
  };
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
    IonLabel,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    IonDatetime,
    IonModal,
    IonButton,
    IonButtons,
    IonChip,
  ],
})
export class Tab2Page implements OnInit {
  private inventory = inject(InventoryService);

  transactions = signal<Transaction[]>([]);
  selectedDate = signal<string | null>(null);
  isCalendarOpen = false;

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
      timestamp: new Date(Date.now() - 30 * 60000),
    },
    {
      id: 'demo-3',
      type: 'restock',
      productId: 'p1',
      productName: 'Bread',
      quantity: 20,
      originalMessage: 'restocked 20 bread',
      language: 'en',
      timestamp: new Date(Date.now() - 2 * 3600000),
    },
    {
      id: 'demo-4',
      type: 'sale',
      productId: 'p3',
      productName: 'Sugar',
      quantity: 5,
      originalMessage: 'ndetengesa 5 sugar',
      language: 'sn',
      timestamp: new Date(Date.now() - 24 * 3600000),
    },
    {
      id: 'demo-5',
      type: 'restock',
      productId: 'p2',
      productName: 'Cooking Oil',
      quantity: 12,
      originalMessage: 'restocked 12 oil bottles',
      language: 'en',
      timestamp: new Date(Date.now() - 24 * 3600000 - 3600000),
    },
    {
      id: 'demo-6',
      type: 'sale',
      productId: 'p4',
      productName: 'Peanut Butter',
      quantity: 4,
      originalMessage: 'sold 4 dovi',
      language: 'sn',
      timestamp: new Date(Date.now() - 2 * 24 * 3600000),
    },
    {
      id: 'demo-7',
      type: 'sale',
      productId: 'p1',
      productName: 'Bread',
      quantity: 6,
      originalMessage: 'sold 6 loaves',
      language: 'en',
      timestamp: new Date(Date.now() - 2 * 24 * 3600000 - 3600000),
    },
    {
      id: 'demo-8',
      type: 'restock',
      productId: 'p3',
      productName: 'Sugar',
      quantity: 25,
      originalMessage: 'restocked 25 sugar',
      language: 'en',
      timestamp: new Date(Date.now() - 3 * 24 * 3600000),
    },
  ];

  // Track expanded state for each day
  expandedDays = signal<Set<string>>(new Set(['today']));

  dailyLedgers = computed<DailyLedger[]>(() => {
    let txns = this.transactions();
    const filterDate = this.selectedDate();

    // Show dummy data if no real transactions
    if (txns.length === 0) {
      txns = this.dummyTransactions;
    }

    // Filter by selected date if set
    if (filterDate) {
      txns = txns.filter(txn => this.formatDateKey(txn.timestamp) === filterDate);
    }

    const groups: Map<string, Transaction[]> = new Map();

    txns.forEach((txn) => {
      const dateKey = this.formatDateKey(txn.timestamp);
      if (!groups.has(dateKey)) {
        groups.set(dateKey, []);
      }
      groups.get(dateKey)!.push(txn);
    });

    const expanded = this.expandedDays();

    return Array.from(groups.entries())
      .sort((a, b) => b[0].localeCompare(a[0])) // Sort by date descending
      .map(([dateKey, dayTxns]) => {
        const sortedTxns = dayTxns.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
        const sales = sortedTxns.filter(t => t.type === 'sale');
        const restocks = sortedTxns.filter(t => t.type === 'restock');

        return {
          date: dateKey,
          dateLabel: this.formatDateLabel(new Date(dateKey)),
          isExpanded: expanded.has(dateKey) || expanded.has(this.getDateAlias(dateKey)),
          transactions: sortedTxns,
          summary: {
            salesCount: sales.length,
            salesQuantity: sales.reduce((sum, t) => sum + t.quantity, 0),
            restockCount: restocks.length,
            restockQuantity: restocks.reduce((sum, t) => sum + t.quantity, 0),
            totalTransactions: sortedTxns.length,
          },
        };
      });
  });

  isShowingDummy = computed(() => this.transactions().length === 0);
  hasDateFilter = computed(() => this.selectedDate() !== null);

  constructor() {
    addIcons({
      arrowDown,
      arrowUp,
      chevronDown,
      chevronForward,
      calendarOutline,
      closeCircle,
      receiptOutline
    });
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

  toggleDay(dateKey: string): void {
    const current = new Set(this.expandedDays());
    const alias = this.getDateAlias(dateKey);

    if (current.has(dateKey) || current.has(alias)) {
      current.delete(dateKey);
      current.delete(alias);
    } else {
      current.add(dateKey);
    }
    this.expandedDays.set(current);
  }

  openCalendar(): void {
    this.isCalendarOpen = true;
  }

  closeCalendar(): void {
    this.isCalendarOpen = false;
  }

  onDateSelected(event: CustomEvent): void {
    const value = event.detail.value;
    if (value) {
      // Extract just the date part (YYYY-MM-DD)
      const dateStr = value.split('T')[0];
      this.selectedDate.set(dateStr);
      // Auto-expand the selected date
      const expanded = new Set(this.expandedDays());
      expanded.add(dateStr);
      this.expandedDays.set(expanded);
    }
    this.closeCalendar();
  }

  clearDateFilter(): void {
    this.selectedDate.set(null);
  }

  getFormattedFilterDate(): string {
    const date = this.selectedDate();
    if (!date) return '';
    return new Date(date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  private formatDateKey(date: Date): string {
    return date.toISOString().split('T')[0];
  }

  private getDateAlias(dateKey: string): string {
    const today = this.formatDateKey(new Date());
    if (dateKey === today) return 'today';
    return dateKey;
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
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  }
}

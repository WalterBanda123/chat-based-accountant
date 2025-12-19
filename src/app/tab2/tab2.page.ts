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
  IonBadge,
  IonItemGroup,
  IonItemDivider,
  IonIcon,
  IonNote,
  IonRefresher,
  IonRefresherContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { arrowDown, arrowUp, cart, cube } from 'ionicons/icons';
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
    IonBadge,
    IonItemGroup,
    IonItemDivider,
    IonIcon,
    IonNote,
    IonRefresher,
    IonRefresherContent,
  ],
})
export class Tab2Page implements OnInit {
  private inventory = inject(InventoryService);

  transactions = signal<Transaction[]>([]);

  groupedTransactions = computed<GroupedTransactions[]>(() => {
    const txns = this.transactions();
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

  constructor() {
    addIcons({ arrowDown, arrowUp, cart, cube });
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
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}

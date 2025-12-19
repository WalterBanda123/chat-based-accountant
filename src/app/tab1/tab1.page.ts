import { Component, inject, ViewChild, ElementRef, AfterViewChecked, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DatePipe, CurrencyPipe } from '@angular/common';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonFooter,
  IonItem,
  IonInput,
  IonButton,
  IonIcon,
  IonSpinner,
  IonCard,
  IonCardContent,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { send, trendingUp, trendingDown, cart } from 'ionicons/icons';
import { ChatService, InventoryService } from '../services';
import { Transaction } from '../models';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    FormsModule,
    DatePipe,
    CurrencyPipe,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonFooter,
    IonItem,
    IonInput,
    IonButton,
    IonIcon,
    IonSpinner,
    IonCard,
    IonCardContent,
  ],
})
export class Tab1Page implements OnInit, AfterViewChecked {
  @ViewChild('messagesContainer') private messagesContainer!: ElementRef;

  chatService = inject(ChatService);
  private inventory = inject(InventoryService);

  messageInput = '';
  todayTransactions = signal<Transaction[]>([]);

  todayStats = computed(() => {
    const txns = this.todayTransactions();
    const sales = txns.filter(t => t.type === 'sale');
    const restocks = txns.filter(t => t.type === 'restock');
    return {
      salesCount: sales.reduce((sum, t) => sum + t.quantity, 0),
      restockCount: restocks.reduce((sum, t) => sum + t.quantity, 0),
      totalTransactions: txns.length,
    };
  });

  constructor() {
    addIcons({ send, trendingUp, trendingDown, cart });
  }

  ngOnInit(): void {
    this.loadTodayTransactions();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  loadTodayTransactions(): void {
    this.inventory.getTransactionsByDate(new Date()).subscribe((txns) => {
      this.todayTransactions.set(txns);
    });
  }

  async sendMessage(): Promise<void> {
    if (!this.messageInput.trim()) return;
    const message = this.messageInput;
    this.messageInput = '';
    await this.chatService.sendMessage(message);
    // Refresh today's stats after a transaction
    setTimeout(() => this.loadTodayTransactions(), 500);
  }

  private scrollToBottom(): void {
    try {
      if (this.messagesContainer) {
        this.messagesContainer.nativeElement.scrollTop =
          this.messagesContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      // ignore scroll errors
    }
  }
}

import { Component, inject, OnInit, signal, computed } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonHeader,
  IonToolbar,
  IonTitle,
  IonContent,
  IonList,
  IonItem,
  IonLabel,
  IonBadge,
  IonIcon,
  IonRefresher,
  IonRefresherContent,
  IonSearchbar,
  IonFab,
  IonFabButton,
  IonModal,
  IonButtons,
  IonButton,
  IonInput,
} from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import { cube, alertCircle, add, close, storefrontOutline } from 'ionicons/icons';
import { InventoryService } from '../services';
import { Product } from '../models';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [
    FormsModule,
    IonHeader,
    IonToolbar,
    IonTitle,
    IonContent,
    IonList,
    IonItem,
    IonLabel,
    IonBadge,
    IonIcon,
    IonRefresher,
    IonRefresherContent,
    IonSearchbar,
    IonFab,
    IonFabButton,
    IonModal,
    IonButtons,
    IonButton,
    IonInput,
  ],
})
export class Tab3Page implements OnInit {
  private inventory = inject(InventoryService);

  products = signal<Product[]>([]);
  filteredProducts = signal<Product[]>([]);
  searchTerm = '';

  // Dummy products to show when no real data exists
  dummyProducts: Product[] = [
    {
      id: 'demo-1',
      name: 'Bread',
      quantity: 24,
      unit: 'loaves',
      aliases: ['chingwa', 'isinkwa'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'demo-2',
      name: 'Cooking Oil',
      quantity: 8,
      unit: 'bottles',
      aliases: ['mafuta', 'amafutha'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'demo-3',
      name: 'Sugar',
      quantity: 3,
      unit: 'kg',
      aliases: ['shuga', 'tswigiri'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'demo-4',
      name: 'Peanut Butter',
      quantity: 0,
      unit: 'jars',
      aliases: ['dovi', 'ipinati bhata'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'demo-5',
      name: 'Rice',
      quantity: 15,
      unit: 'kg',
      aliases: ['mupunga', 'ilayisi'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: 'demo-6',
      name: 'Eggs',
      quantity: 2,
      unit: 'trays',
      aliases: ['mazai', 'amaqanda'],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  // Check if showing dummy data
  isShowingDummy = computed(() => this.products().length === 0);

  // Add product modal
  isModalOpen = false;
  newProduct = {
    name: '',
    quantity: 0,
    unit: 'units',
    aliases: '',
  };
  isSaving = false;

  constructor() {
    addIcons({ cube, alertCircle, add, close, storefrontOutline });
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.inventory.getProducts().subscribe((products) => {
      this.products.set(products);
      this.filterProducts();
    });
  }

  handleRefresh(event: CustomEvent): void {
    this.loadProducts();
    setTimeout(() => {
      (event.target as HTMLIonRefresherElement).complete();
    }, 500);
  }

  onSearchChange(event: CustomEvent): void {
    this.searchTerm = (event.detail.value || '').toLowerCase();
    this.filterProducts();
  }

  private filterProducts(): void {
    const term = this.searchTerm;
    let productsToFilter = this.products().length > 0 ? this.products() : this.dummyProducts;

    if (!term) {
      this.filteredProducts.set(productsToFilter);
      return;
    }
    this.filteredProducts.set(
      productsToFilter.filter(
        (p) =>
          p.name.toLowerCase().includes(term) ||
          p.aliases.some((a) => a.toLowerCase().includes(term))
      )
    );
  }

  getStockStatus(quantity: number): 'success' | 'warning' | 'danger' {
    if (quantity <= 0) return 'danger';
    if (quantity <= 5) return 'warning';
    return 'success';
  }

  getStockLabel(quantity: number): string {
    if (quantity <= 0) return 'Out of stock';
    if (quantity <= 5) return 'Low stock';
    return 'In stock';
  }

  // Modal methods
  openAddModal(): void {
    this.newProduct = { name: '', quantity: 0, unit: 'units', aliases: '' };
    this.isModalOpen = true;
  }

  closeModal(): void {
    this.isModalOpen = false;
  }

  async saveProduct(): Promise<void> {
    if (!this.newProduct.name.trim()) return;

    this.isSaving = true;
    try {
      const aliasArray = this.newProduct.aliases
        .split(',')
        .map((a) => a.trim())
        .filter((a) => a.length > 0);

      await this.inventory.addProduct({
        name: this.newProduct.name.trim(),
        quantity: this.newProduct.quantity,
        unit: this.newProduct.unit || 'units',
        aliases: aliasArray,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      this.closeModal();
      this.loadProducts();
    } catch (error) {
      console.error('Error saving product:', error);
    } finally {
      this.isSaving = false;
    }
  }
}

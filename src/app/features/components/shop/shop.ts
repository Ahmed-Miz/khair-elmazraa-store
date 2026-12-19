import { Component, computed, HostListener, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { DecimalPipe } from '@angular/common';
import { ProductService } from '../../../core/model/supabaseService/product-service';
import { ShopInterface } from '../../../core/interface/shop-interface';
import { CartService } from '../../../core/model/supabaseService/cart-service';
import { ToastrService } from 'ngx-toastr';
import { Navbar } from '../../services/navbar';

@Component({
  selector: 'app-shop',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './shop.html',
  styleUrl: './shop.css',
})
export class Shop implements OnInit {
  private readonly productService = inject(ProductService);
  private readonly cartService = inject(CartService);
  private readonly navbarService = inject(Navbar);
  private readonly toastrService = inject(ToastrService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  activeCategory = signal<string>('الكل');
  products = signal<ShopInterface[]>([]);
  categories = signal<any[]>([]);
  searchQuery = signal<string>('');
  cunt = signal<number>(0);

  selectedWeights = signal<Record<number, number>>({});
  selectedCounts = signal<Record<number, number>>({});
  selectedProduct = signal<ShopInterface | null>(null);

  readonly cardWeights = [0.25, 0.5, 1];
  readonly modalExtraWeights = [1.25, 1.5];

  ngOnInit(): void {
    this.getProducts();
    this.getcategories();
    this.route.queryParams.subscribe((params) => {
      const category = params['category'] || 'الكل';
      const search = params['search'] || params['q'] || '';
      this.searchQuery.set(search);
      this.activeCategory.set(category);
      this.selectCategory(category);
    });
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.selectedProduct()) {
      this.closeProductModal();
    }
  }

  getProducts(): void {
    this.productService.getProduct().subscribe({
      next: (res) => {
        this.products.set(res.data);
        this.cunt.set(res.data.length);
        this.selectCategory('الكل');
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  getcategories(): void {
    this.navbarService.categories().subscribe({
      next: (res) => {
        this.categories.set(res.data);
      },
      error: (err) => {
        console.log(err.data);
      },
    });
  }

  filteredArticles = computed(() => {
    const allItems = this.products();
    const category = this.activeCategory();
    const query = this.searchQuery();
    return allItems.filter((item) => {
      const matchesCategory = category === 'الكل' || item.category === category;
      const itemTitle = item.title || item.description || '';
      const matchesSearch = !query || itemTitle.includes(query);
      return matchesCategory && matchesSearch;
    });
  });

  selectCategory(id: any): void {
    this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { category: id === 'الكل' ? null : id },
      queryParamsHandling: 'merge',
    });
  }

  shortDescription(text?: string | null, maxWords = 4): string {
    const clean = String(text ?? '').trim();
    if (!clean) return '';
    const words = clean.split(/\s+/);
    return words.length > maxWords ? words.slice(0, maxWords).join(' ') + '...' : clean;
  }

  getWeight(productId: number): number {
    const w = this.selectedWeights()[productId];
    return typeof w === 'number' && w >= 0.25 ? Math.round(w * 100) / 100 : 0.25;
  }

  onSelectWeight(productId: number, weight: number): void {
    const clean = !Number.isFinite(weight) || weight < 0.25 ? 0.25 : Math.round(weight * 100) / 100;
    this.selectedWeights.update((curr) => ({ ...curr, [productId]: clean }));
  }

  getUnitCount(productId: number): number {
    const c = this.selectedCounts()[productId];
    return typeof c === 'number' && c >= 1 ? Math.floor(c) : 1;
  }

  setUnitCount(productId: number, count: number): void {
    const clean = !Number.isFinite(count) || count < 1 ? 1 : Math.floor(count);
    this.selectedCounts.update((curr) => ({ ...curr, [productId]: clean }));
  }

  increaseUnitCount(productId: number): void {
    this.setUnitCount(productId, this.getUnitCount(productId) + 1);
  }

  decreaseUnitCount(productId: number): void {
    this.setUnitCount(productId, Math.max(1, this.getUnitCount(productId) - 1));
  }

  getCalculatedPrice(product: ShopInterface): number {
    const price = Number(product.price ?? 0);
    const count = this.getUnitCount(product.id);
    if (product.is_weighted === false) {
      return Math.round(price * count * 100) / 100;
    }
    const weight = this.getWeight(product.id);
    return Math.round(price * weight * count * 100) / 100;
  }

  openProductModal(product: ShopInterface): void {
    this.selectedProduct.set(product);
  }

  closeProductModal(): void {
    this.selectedProduct.set(null);
  }

  addToItems(productId: number, weight?: number, unitCount = 1, closeModalAfter = false): void {
    const selectedWeight = this.getWeight(productId);
    const finalWeight = weight ?? selectedWeight;
    const cleanCount = Math.max(1, Math.floor(Number(unitCount) || 1));

    this.cartService.addToCart(productId, finalWeight, cleanCount).subscribe({
      next: () => {
        this.toastrService.success('تم إضافة المنتج إلى السلة بنجاح!', 'نجاح', {
          closeButton: true,
        });
        this.cartService.loadCartCount();
        if (closeModalAfter) {
          this.closeProductModal();
        }
      },
      error: (err) => {
        console.log(err);
        this.toastrService.warning('هذا المنتج موجود بالفعل في السلة!', 'تنبيه', {
          closeButton: true,
        });
      },
    });
  }
}

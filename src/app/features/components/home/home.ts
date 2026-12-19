import { Component, inject, OnInit, signal } from '@angular/core';
import { HeroBanner } from './hero-banner/hero-banner';
import { CategoryBanner } from './category-banner/category-banner';
import { Offers } from './offers/offers';
import { RouterLink } from '@angular/router';
import { Feature, ProductInterface } from '../../../core/interface/home-interface';
import { HomeService } from '../../../core/model/supabaseService/home-service';
import { CartService } from '../../../core/model/supabaseService/cart-service';
import { ToastrService } from 'ngx-toastr';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-home',
  imports: [HeroBanner, CategoryBanner, Offers, RouterLink, DecimalPipe],
  templateUrl: './home.html',
  styleUrl: './home.css',
})
export class Home implements OnInit {
  private readonly homeService = inject(HomeService);
  private readonly cartService = inject(CartService);
  private readonly toastrService = inject(ToastrService);
  products = signal<ProductInterface[]>([]);
  offers = signal<any[]>([]);
  heroTitle = signal<string>('');
  heroSubtitle = signal<string>('');
  heroVideoUrl = signal<string>('');
  selectedProduct = signal<ProductInterface | null>(null);
  selectedWeights = signal<Record<number, number>>({});
  selectedCounts = signal<Record<number, number>>({});
  readonly cardWeights = [0.25, 0.5, 1];

  features = signal<Feature[]>([
    {
      id: '1',
      title: 'ضمان الجودة',
      description: 'استرجاع أو استبدال فوراً لو الطلب ما عجبكش.',
      icon: 'fa-solid fa-shield-halved',
    },
    {
      id: '2',
      title: 'تغليف حراري',
      description: 'حفظ برودة الشحنة لحد باب البيت.',
      icon: 'fa-solid fa-snowflake',
    },
    {
      id: '3',
      title: 'شفافية الوزن',
      description: 'الوزن الفعلي بيحدد على الميزان قبل التغليف.',
      icon: 'fa-solid fa-box-open',
    },
  ]);

  ngOnInit(): void {
    this.getHomeProduct();
    this.homeFeaturedProducts();
    this.homeOffers();
  }

  openProductModal(product: ProductInterface): void {
    this.selectedProduct.set(product);
  }

  closeProductModal(): void {
    this.selectedProduct.set(null);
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

  getCalculatedPrice(product: ProductInterface): number {
    const price = Number(product.price ?? 0);
    const count = this.getUnitCount(product.id);
    if (product.is_weighted === false) {
      return Math.round(price * count * 100) / 100;
    }
    const weight = this.getWeight(product.id);
    return Math.round(price * weight * count * 100) / 100;
  }
  getHomeProduct(): void {
    this.homeService.getHome().subscribe({
      next: (res) => {
        this.heroTitle.set(res.data[0].hero_title);
        this.heroSubtitle.set(res.data[0].hero_subtitle);
        this.heroVideoUrl.set(res.data[0].hero_video_url);
        console.log(this.heroTitle(), this.heroSubtitle(), this.heroVideoUrl());
      },
      error: (err) => {
        console.log(err);
      },
    });
  }
  homeFeaturedProducts(): void {
    this.homeService.homeFeaturedProducts().subscribe({
      next: (res) => {
        console.log(res.data);
        this.products.set(res.data);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }
  homeOffers(): void {
    this.homeService.homeOffers().subscribe({
      next: (res) => {
        console.log(res.data);
        this.offers.set(res.data);
      },
      error: (err) => {
        console.log(err);
      },
    });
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

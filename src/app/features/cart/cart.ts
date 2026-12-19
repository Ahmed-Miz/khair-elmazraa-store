import { Component, inject, OnDestroy, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../../core/model/supabaseService/cart-service';
import { CartInterface } from '../../core/interface/cart-interface';
import { DecimalPipe } from '@angular/common';

@Component({
  selector: 'app-cart',
  imports: [RouterLink, DecimalPipe],
  templateUrl: './cart.html',
  styleUrl: './cart.css',
})
export class Cart implements OnInit {
  private cartService = inject(CartService);
  private readonly stepWeight = 0.25;

  cartItems = this.cartService.cartItems;
  deliveryFee = 35; // رسوم التوصيل الثابتة في الإسكندرية

  ngOnInit(): void {
    this.getCartItems();
  }

  private roundTwo(val: number): number {
    return Math.round(val * 100) / 100;
  }

  private isWeightedItem(item: CartInterface): boolean {
    if (item.offers) {
      return false;
    }
    const prod = item.products as any;
    return prod?.is_weighted !== false;
  }

  getCartItems(): void {
    this.cartService.getCartItems().subscribe({
      next: (res) => {
        this.cartItems.set(res);
        this.cartService.countCart.set(res.length);
        console.log(this.cartItems());
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  // زيادة الوزن (0.25 كجم)
  increaseQty(item: CartInterface) {
    const updatedQty = this.roundTwo(Number(item.quantity || 0) + this.stepWeight);

    this.cartService.updateQuantity(item.id, updatedQty).subscribe({
      next: (res) => {
        if (res && res.success === false) {
          console.error('فشل التحديث:', res);
          return;
        }
        this.cartItems.update((items) =>
          items.map((i) => (i.id === item.id ? { ...i, quantity: updatedQty } : i)),
        );
        console.log('تم التحديث بنجاح:', res);
      },
      error: (err) => {
        console.error('خطأ في التحديث:', err);
      },
    });
  }

  // تقليل الوزن (0.25 كجم)
  decreaseQty(item: CartInterface) {
    const updatedQty = this.roundTwo(Number(item.quantity || 0) - this.stepWeight);

    if (updatedQty < this.stepWeight) {
      this.removeItem(item.id);
      return;
    }

    this.cartService.updateQuantity(item.id, updatedQty).subscribe({
      next: (res) => {
        if (res && res.success === false) {
          console.error('فشل التحديث:', res);
          return;
        }
        this.cartItems.update((items) =>
          items.map((i) => (i.id === item.id ? { ...i, quantity: updatedQty } : i)),
        );
        console.log(res);
      },
      error: (err) => {
        console.log(err);
      },
    });
  }

  // حذف منتج أو عرض من السلة
  removeItem(id: number) {
    this.cartService.removeItem(id).subscribe({
      next: (res) => {
        this.getCartItems();
        console.log(res);
      },
      error: (err) => {
        console.log(err);
      },
    });
    this.cartItems.update((items) => items.filter((i) => i.id !== id));
  }

  // إجمالي الوزن للمنتجات الموزونة فقط (الوزن × الكمية)
  getItemTotalWeight(item: CartInterface): number {
    if (!this.isWeightedItem(item)) {
      return 0;
    }
    const totalWeight = Number(item.quantity || 0) * this.getItemCount(item);
    return this.roundTwo(totalWeight);
  }

  // إجمالي سعر الصنف الواحد (يراعى العروض والمنتجات الوزنية والقطع)
  getItemTotalPrice(item: CartInterface): number {
    const count = this.getItemCount(item);

    // لو عنصر عرض: سعر العرض × الكمية
    if (item.offers) {
      const offerPrice = Number(item.offers.price ?? 0);
      return this.roundTwo(offerPrice * count);
    }

    const productPrice = Number(item.products?.price ?? 0);

    // لو منتج غير موزون (بالقطعة): السعر × الكمية
    if (!this.isWeightedItem(item)) {
      return this.roundTwo(productPrice * count);
    }

    // لو منتج موزون: سعر الكيلو × الوزن × الكمية
    const weight = Number(item.quantity || 0);
    return this.roundTwo(productPrice * weight * count);
  }

  // زيادة الكمية (العدد)
  increaseCount(item: CartInterface): void {
    const nextCount = this.getItemCount(item) + 1;

    this.cartService.updateUnitCount(item.id, nextCount).subscribe({
      next: (res) => {
        if (res && res.success === false) {
          console.error('فشل تحديث العدد:', res);
          return;
        }
        this.cartItems.update((items) =>
          items.map((i) => (i.id === item.id ? ({ ...i, unit_count: nextCount } as any) : i)),
        );
      },
      error: (err) => {
        console.error('خطأ في تحديث العدد:', err);
      },
    });
  }

  // تقليل الكمية (العدد)
  decreaseCount(item: CartInterface): void {
    const currentCount = this.getItemCount(item);
    if (currentCount <= 1) return;
    const nextCount = currentCount - 1;

    this.cartService.updateUnitCount(item.id, nextCount).subscribe({
      next: (res) => {
        if (res && res.success === false) {
          console.error('فشل تحديث العدد:', res);
          return;
        }
        this.cartItems.update((items) =>
          items.map((i) => (i.id === item.id ? ({ ...i, unit_count: nextCount } as any) : i)),
        );
      },
      error: (err) => {
        console.error('خطأ في تحديث العدد:', err);
      },
    });
  }

  // عدد الوحدات (الكمية: 1, 2, 3...)
  getItemCount(item: CartInterface): number {
    const c = Number(item.unit_count ?? 1);
    return Number.isFinite(c) && c >= 1 ? Math.floor(c) : 1;
  }

  // حساب المجموع الفرعي للمنتجات والعروض
  getSubtotal(): number {
    const sum = this.cartItems().reduce((acc, item) => acc + this.getItemTotalPrice(item), 0);
    return this.roundTwo(sum);
  }

  // حساب الإجمالي النهائي
  getTotal(): number {
    const subtotal = this.getSubtotal();
    return subtotal > 0 ? this.roundTwo(subtotal + this.deliveryFee) : 0;
  }
}

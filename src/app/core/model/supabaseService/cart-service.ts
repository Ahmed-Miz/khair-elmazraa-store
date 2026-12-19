import { CartInterface } from './../../interface/cart-interface';
import { inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { finalize, from, Observable, of } from 'rxjs';
import { isPlatformBrowser } from '@angular/common';
import { MyCustomService } from './my-custom-service';
import { NgxSpinnerService } from 'ngx-spinner';

@Injectable({
  providedIn: 'root',
})
export class CartService {
  private supabase = inject(MyCustomService);
  private pLATFORM_ID = inject(PLATFORM_ID);
  public cartItems = signal<CartInterface[]>([]);
  public countCart = signal<number>(0);
  private ngxSpinnerService = inject(NgxSpinnerService);

  getGuestId(): string {
    let guestId;
    if (isPlatformBrowser(this.pLATFORM_ID)) {
      guestId = localStorage.getItem('cart_guestId');
    }

    if (!guestId) {
      guestId = 'guestId_' + Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
      if (isPlatformBrowser(this.pLATFORM_ID)) {
        localStorage.setItem('cart_guestId', guestId);
      }
    }
    return guestId;
  }

  private normalizeWeight(weight?: number): number {
    const num = Number(weight);
    if (!Number.isFinite(num) || num < 0.25) {
      return 0.25;
    }
    return Math.round(num * 100) / 100;
  }

  addOffers(offerId: number): Observable<any> {
    const guestId = this.getGuestId();
    this.ngxSpinnerService.show();
    return from(
      this.supabase.client
        .from('cart_items')
        .insert([
          {
            guest_id: guestId,
            offer_id: offerId || null,
            product_id: null,
            quantity: 1,
          },
        ])
        .select()
        .then((res) => {
          if (res.error) throw res.error;
          return res.data;
        }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  // يستقبل الوزن (يبدأ من 0.25 افتراضياً لو لم يُمرر)
  addToCart(productId: number, weight: number = 0.25, unitCount: number = 1): Observable<any> {
    const guestId = this.getGuestId();
    const cleanWeight = this.normalizeWeight(weight);
    const cleanCount = Math.max(1, Math.floor(Number(unitCount) || 1));
    this.ngxSpinnerService.show();

    return from(
      this.supabase.client
        .from('cart_items')
        .insert([
          {
            guest_id: guestId,
            offer_id: null,
            product_id: productId || null,
            quantity: cleanWeight,
            unit_count: cleanCount,
          },
        ])
        .select()
        .then((res) => {
          if (res.error) throw res.error;
          return res.data;
        }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  getCartItems(): Observable<any> {
    const currentGuestId = this.getGuestId();
    this.ngxSpinnerService.show();
    return from(
      this.supabase.client
        .from('cart_items')
        .select(
          `
        id,
        quantity,
        unit_count,
        product_id,
        offers ( id, title, price, image_url, saving_amount ),
        products (
          id,
          title,
          price,
          image_url,
          tag
        )
      `,
        )
        .eq('guest_id', currentGuestId)
        .then((response) => {
          if (response.error) {
            throw response.error;
          }
          return response.data;
        }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  removeItem(cartItemId: number): Observable<any> {
    this.ngxSpinnerService.show();
    return from(
      this.supabase.client.from('cart_items').delete().eq('id', cartItemId).select(),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  updateQuantity(cartItemId: number, newQuantity: number): Observable<any> {
    const cleanQuantity = this.normalizeWeight(newQuantity);
    this.ngxSpinnerService.show();

    return from(
      this.supabase.client.rpc('update_cart_item_quantity', {
        p_cart_item_id: cartItemId,
        p_new_quantity: cleanQuantity,
      }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  loadCartCount() {
    const currentGuestId = this.getGuestId();

    this.supabase.client
      .from('cart_items')
      .select('id', { count: 'exact' })
      .eq('guest_id', currentGuestId)
      .then((res) => {
        if (!res.error) {
          this.countCart.set(res.count || 0);
        }
      });
  }

  updateUnitCount(cartItemId: number, newCount: number): Observable<any> {
    const cleanCount = Math.max(1, Math.floor(Number(newCount) || 1));
    this.ngxSpinnerService.show();

    return from(
      this.supabase.client.rpc('update_cart_item_unit_count', {
        p_cart_item_id: cartItemId,
        p_new_count: cleanCount,
      }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  clearCart(userId: number[]): Observable<any> {
    this.cartItems.set([]);
    this.countCart.set(0);
    if (userId.length === 0) return of(null);
    return from(this.supabase.client.from('cart_items').delete().in('id', userId));
  }
}

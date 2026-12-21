import { Component, computed, inject, OnInit, PLATFORM_ID, signal } from '@angular/core';
import { TrackOrderService } from '../../../core/model/supabaseService/track-order-service';
import { DatePipe, DecimalPipe, isPlatformBrowser, NgClass } from '@angular/common';
import { TrackOrderInterface } from '../../../core/interface/track-order-interface';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-track-order',
  imports: [DatePipe, NgClass, RouterLink, DecimalPipe],
  templateUrl: './track-order.html',
  styleUrl: './track-order.css',
})
export class TrackOrder implements OnInit {
  private readonly trackOrderService = inject(TrackOrderService);
  private readonly pLATFORM_ID = inject(PLATFORM_ID);
  guestId = signal<string | null>(null);
  latestOrder = signal<TrackOrderInterface[]>([]);
  isLoading = signal<boolean>(true);
  isBrowseModalOpen = signal<boolean>(false);

  // فلترة الأوردر: يظهر لو مش delivered، أو لو delivered وعدّى عليه أقل من ساعتين
  activeOrders = computed(() => {
    return this.latestOrder().filter((order: any) => {
      if (order.status !== 'delivered') return true;

      const deliveredAt = order.delivered_at || order.updated_at || order.created_at;
      if (!deliveredAt) return false;

      const diffInHours = (Date.now() - new Date(deliveredAt).getTime()) / (1000 * 60 * 60);
      return diffInHours < 2;
    });
  });

  ngOnInit(): void {
    if (isPlatformBrowser(this.pLATFORM_ID)) {
      const savedGuestId = localStorage.getItem('cart_guestId')?.trim() ?? null;
      this.guestId.set(savedGuestId);
    }
    this.lodeOrders(this.guestId());
  }

  lodeOrders(guestId: string | null): void {
    if (!guestId) {
      this.isLoading.set(false);
      this.isBrowseModalOpen.set(true);
      return;
    }

    this.isLoading.set(true);
    this.trackOrderService.getLatestOrderByGuestId(guestId).subscribe({
      next: (res) => {
        // لو res مصفوفة نخزنها زي ما هي، ولو Object واحد نحطه في مصفوفة عشان @for يشتغل
        const ordersList = Array.isArray(res) ? res : res ? [res] : [];
        this.latestOrder.set(ordersList);
        this.isLoading.set(false);

        if (this.activeOrders().length === 0) {
          this.isBrowseModalOpen.set(true);
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.isBrowseModalOpen.set(true);
      },
    });
  }
}

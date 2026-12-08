import { inject, Injectable } from '@angular/core';
import { MyCustomService } from './my-custom-service';
import { finalize, from, Observable } from 'rxjs';
import { NgxSpinnerService } from 'ngx-spinner';
import { TrafficTrackingService } from '../../../features/services/traffic-tracking-service';

@Injectable({
  providedIn: 'root',
})
export class CheckoutService {
  private readonly myCustomService = inject(MyCustomService);
  private ngxSpinnerService = inject(NgxSpinnerService);

  private readonly trafficTracking = inject(TrafficTrackingService);

  createOrder(orderPayload: Record<string, unknown>): Observable<any> {
    const enrichedPayload = {
      ...orderPayload,
      traffic_source:
        (orderPayload['traffic_source'] as string | undefined) ||
        this.trafficTracking.getCurrentSource(),
    };

    this.ngxSpinnerService.show();
    return from(
      this.myCustomService.client.rpc('create_guest_order', { payload: enrichedPayload }),
    ).pipe(
      finalize(() => {
        this.ngxSpinnerService.hide();
      }),
    );
  }

  clearCart(userId: number[]): Observable<any> {
    return from(this.myCustomService.client.from('cart_items').delete().in('id', userId));
  }
}

import { inject, Injectable } from '@angular/core';
import { MyCustomService } from './my-custom-service';
import { from, map, Observable, of } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class TrackOrderService {
  private readonly supabase = inject(MyCustomService);
  getLatestOrderByGuestId(guestId: string): Observable<any> {
    if (!guestId) return of(null);
    return from(
      this.supabase.client
        .from('orders')
        .select('*')
        .eq('guest_id', guestId)
        .order('created_at', { ascending: false })
        .limit(1),
    ).pipe(
      map(({ data, error }) => {
        if (error) throw error;
        return data[0];
      }),
    );
  }
}

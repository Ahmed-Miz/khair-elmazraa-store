import { NgxSpinnerService } from 'ngx-spinner';
import { inject, Injectable } from '@angular/core';
import { MyCustomService } from '../../core/model/supabaseService/my-custom-service';
import { finalize, from, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Navbar {
  private readonly supabase = inject(MyCustomService);

  categories(): Observable<any> {
    return from(
      this.supabase.client
        .from('categories')
        .select('*')
        .then((res) => res),
    ).pipe(finalize(() => {}));
  }
}

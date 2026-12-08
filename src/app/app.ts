import { FlowbiteService } from './features/services/flowbite.service/flowbite.service';
import { Component, inject, PLATFORM_ID, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { initFlowbite } from 'flowbite';
import { NavbarComponent } from './shared/components/navbar/navbar';
import { Footer } from './shared/components/footer/footer';
import { CartService } from './core/model/supabaseService/cart-service';
import { NgxSpinnerComponent } from 'ngx-spinner';
import { TrafficTrackingService } from './features/services/traffic-tracking-service';
import { isPlatformBrowser } from '@angular/common';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, Footer, NgxSpinnerComponent],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  protected readonly title = signal('khair.almazraa');
  private cartService = inject(CartService);
  private readonly trafficTracking = inject(TrafficTrackingService);
  private readonly platformId = inject(PLATFORM_ID);
  constructor(private FlowbiteService: FlowbiteService) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      void this.trafficTracking.initTracking();
      this.FlowbiteService.loadFlowbite((flowbite) => {
        initFlowbite();
        this.cartService.getGuestId();
      });
    }
  }
}

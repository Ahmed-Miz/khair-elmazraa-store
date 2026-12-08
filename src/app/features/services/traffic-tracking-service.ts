import { Injectable, PLATFORM_ID, inject } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { MyCustomService } from '../../core/model/supabaseService/my-custom-service';

export type TrafficSourceKey = 'facebook' | 'instagram' | 'tiktok' | 'search' | 'direct' | 'other';

@Injectable({ providedIn: 'root' })
export class TrafficTrackingService {
  private readonly platformId = inject(PLATFORM_ID);
  private readonly supabase = inject(MyCustomService);

  private readonly SOURCE_KEY = 'store_traffic_source';
  private readonly SESSION_KEY = 'store_session_id';
  private readonly TRACKED_KEY = 'store_visit_logged';

  async initTracking(): Promise<void> {
    if (!isPlatformBrowser(this.platformId)) return;

    const sessionId = this.getOrCreateSessionId();
    const detected = this.detectSource();
    const savedSource = sessionStorage.getItem(this.SOURCE_KEY) as TrafficSourceKey | null;

    // لو دخل برابط جديد فيه UTM أو مصدر خارجي حدّث المصدر، وإلا احتفظ بالمصدر الحالي للجلسة
    const finalSource: TrafficSourceKey =
      detected.hasExplicitSource || !savedSource ? detected.source : savedSource;

    sessionStorage.setItem(this.SOURCE_KEY, finalSource);

    // سجل الزيارة مرة واحدة لكل جلسة (أو لو دخل من حملة جديدة)
    const trackSignature = `${sessionId}:${finalSource}`;
    if (sessionStorage.getItem(this.TRACKED_KEY) === trackSignature) return;

    sessionStorage.setItem(this.TRACKED_KEY, trackSignature);

    await this.supabase.client.from('traffic_events').insert({
      session_id: sessionId,
      source_key: finalSource,
      utm_source: detected.utmSource,
      utm_medium: detected.utmMedium,
      referrer: detected.referrer,
    });
  }

  getCurrentSource(): TrafficSourceKey {
    if (!isPlatformBrowser(this.platformId)) return 'direct';
    return (sessionStorage.getItem(this.SOURCE_KEY) as TrafficSourceKey) || 'direct';
  }

  private getOrCreateSessionId(): string {
    let id = sessionStorage.getItem(this.SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(this.SESSION_KEY, id);
    }
    return id;
  }

  private detectSource(): {
    source: TrafficSourceKey;
    utmSource: string | null;
    utmMedium: string | null;
    referrer: string | null;
    hasExplicitSource: boolean;
  } {
    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source')?.trim().toLowerCase() || null;
    const utmMedium = params.get('utm_medium')?.trim().toLowerCase() || null;
    const referrer = document.referrer?.trim().toLowerCase() || null;

    if (utmSource) {
      return {
        source: this.mapRawToSource(utmSource),
        utmSource,
        utmMedium,
        referrer,
        hasExplicitSource: true,
      };
    }

    if (referrer && !referrer.includes(window.location.hostname.toLowerCase())) {
      return {
        source: this.mapRawToSource(referrer),
        utmSource: null,
        utmMedium,
        referrer,
        hasExplicitSource: true,
      };
    }

    return {
      source: 'direct',
      utmSource: null,
      utmMedium: null,
      referrer: null,
      hasExplicitSource: false,
    };
  }

  private mapRawToSource(raw: string): TrafficSourceKey {
    if (raw.includes('facebook') || raw === 'fb' || raw.includes('fb.com')) return 'facebook';
    if (raw.includes('instagram') || raw === 'ig') return 'instagram';
    if (raw.includes('tiktok') || raw === 'tt') return 'tiktok';
    if (
      raw.includes('google') ||
      raw.includes('bing') ||
      raw.includes('yahoo') ||
      raw.includes('duckduckgo') ||
      raw === 'search'
    ) {
      return 'search';
    }
    return 'other';
  }
}

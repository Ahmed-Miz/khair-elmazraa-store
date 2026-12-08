import { TestBed } from '@angular/core/testing';

import { TrafficTrackingService } from './traffic-tracking-service';

describe('TrafficTrackingService', () => {
  let service: TrafficTrackingService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TrafficTrackingService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

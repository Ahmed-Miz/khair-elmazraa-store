import { TestBed } from '@angular/core/testing';

import { TrackOrder } from './track-order';

describe('TrackOrder', () => {
  let service: TrackOrder;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TrackOrder);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});

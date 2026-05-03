import { Injectable, signal } from '@angular/core';
import { Subject } from 'rxjs';

export interface ConfirmConfig {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class ConfirmService {
  private configSignal = signal<ConfirmConfig | null>(null);
  private responseSubject = new Subject<boolean>();

  config = this.configSignal.asReadonly();

  confirm(config: ConfirmConfig): Promise<boolean> {
    this.configSignal.set({
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      isDestructive: false,
      ...config
    });
    
    this.responseSubject = new Subject<boolean>();
    return new Promise((resolve) => {
      this.responseSubject.subscribe({
        next: (val) => {
          this.configSignal.set(null);
          resolve(val);
        }
      });
    });
  }

  respond(result: boolean) {
    if (this.configSignal()) {
      this.responseSubject.next(result);
      this.responseSubject.complete();
    }
  }
}

import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { ToastComponent } from './shared/components/toast/toast.component';
import { ThemedDialogComponent } from './shared/components/confirm-dialog/themed-dialog.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, ToastComponent, ThemedDialogComponent],
  template: `
    <router-outlet />
    <app-toast />
    <app-themed-dialog />
  `,
})
export class AppComponent {}

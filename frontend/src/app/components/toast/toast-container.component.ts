import { Component, inject } from '@angular/core';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-toast-container',
  standalone: true,
  template: `
    <div class="toast-stack" aria-live="polite" aria-atomic="false">
      @for (toast of toastService.toasts(); track toast.id) {
        <div class="toast" [class]="'toast toast-' + toast.type" role="status">
          <span class="toast-dot" aria-hidden="true"></span>
          <span class="toast-message">{{ toast.message }}</span>
          <button
            type="button"
            class="toast-close"
            (click)="toastService.dismiss(toast.id)"
            aria-label="Fechar notificação"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>
      }
    </div>
  `,
  styles: `
    .toast-stack {
      position: fixed;
      right: 20px;
      bottom: 20px;
      z-index: 80;
      display: flex;
      flex-direction: column;
      gap: 10px;
      max-width: 380px;
      pointer-events: none;
    }

    .toast {
      pointer-events: auto;
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 12px 14px;
      background-color: var(--ink);
      color: #ffffff;
      border-radius: var(--radius-md);
      box-shadow: var(--shadow-md);
      font-size: 13.5px;
      line-height: 1.4;
      animation: slideUp 180ms cubic-bezier(0.16, 1, 0.3, 1);
    }

    .toast-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      flex-shrink: 0;
      background-color: #d6d3d1;
    }

    .toast-success .toast-dot {
      background-color: #4ade80;
    }

    .toast-error {
      background-color: #7f1d1d;
    }

    .toast-error .toast-dot {
      background-color: #fca5a5;
    }

    .toast-message {
      flex: 1;
    }

    .toast-close {
      display: inline-flex;
      padding: 4px;
      border: none;
      background: transparent;
      color: rgba(255, 255, 255, 0.72);
      border-radius: 6px;
    }

    .toast-close:hover {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.12);
    }

    @media (max-width: 640px) {
      .toast-stack {
        left: 16px;
        right: 16px;
        bottom: 16px;
        max-width: none;
      }
    }
  `,
})
export class ToastContainerComponent {
  protected readonly toastService = inject(ToastService);
}

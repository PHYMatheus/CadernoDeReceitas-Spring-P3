import { Component, computed, effect, HostListener, inject, input, output, signal } from '@angular/core';
import { formatDuration, Receita } from '../../models/receita.model';
import { ToastService } from '../../services/toast.service';

@Component({
  selector: 'app-receita-detail-modal',
  standalone: true,
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <section
        class="modal-panel"
        role="dialog"
        aria-modal="true"
        [attr.aria-labelledby]="'detail-title-' + receita().id"
        (click)="$event.stopPropagation()"
      >
        <header class="modal-header">
          <div class="detail-badges">
            <span class="badge badge-accent">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
              {{ formattedDuration() }}
            </span>
            <span class="badge badge-neutral">
              {{ receita().ingredientes.length }}
              {{ receita().ingredientes.length === 1 ? 'ingrediente' : 'ingredientes' }}
            </span>
            <span class="detail-id">#{{ receita().id }}</span>
          </div>

          <button
            type="button"
            class="btn btn-ghost btn-icon"
            (click)="close.emit()"
            aria-label="Fechar detalhes da receita"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <div class="modal-body detail-body">
          <h2 [id]="'detail-title-' + receita().id" class="detail-title">{{ receita().nome }}</h2>

          @if (confirmingDelete()) {
            <div class="delete-confirm" role="alert">
              <p>Deseja mesmo excluir <strong>{{ receita().nome }}</strong>? Essa ação não pode ser desfeita.</p>
              <div class="delete-confirm-actions">
                <button
                  type="button"
                  class="btn btn-secondary btn-sm"
                  [disabled]="deleting()"
                  (click)="confirmingDelete.set(false)"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  class="btn btn-danger btn-sm"
                  [disabled]="deleting()"
                  (click)="confirmDelete.emit(receita().id)"
                >
                  {{ deleting() ? 'Excluindo...' : 'Confirmar exclusão' }}
                </button>
              </div>
            </div>
          }

          <section class="detail-section">
            <div class="section-header">
              <h3 class="section-title">Ingredientes</h3>
              <div class="section-meta">
                @if (checkedCount() > 0) {
                  <span class="checked-progress">{{ checkedCount() }}/{{ receita().ingredientes.length }} separados</span>
                }
                <button type="button" class="btn btn-ghost btn-sm" (click)="copyIngredients()">
                  Copiar lista
                </button>
              </div>
            </div>

            <ul class="ingredients-list">
              @for (item of receita().ingredientes; track $index) {
                <li>
                  <label class="ingredient-check" [class.is-checked]="isChecked($index)">
                    <input
                      type="checkbox"
                      [checked]="isChecked($index)"
                      (change)="toggleIngredient($index)"
                    />
                    <span class="checkmark" aria-hidden="true">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                        <path d="M5 12l5 5L20 7" />
                      </svg>
                    </span>
                    <span class="ingredient-text">{{ item }}</span>
                  </label>
                </li>
              }
            </ul>
          </section>

          <section class="detail-section">
            <h3 class="section-title">Modo de preparo</h3>
            <p class="tutorial-text">{{ receita().tutorialPreparo }}</p>
          </section>
        </div>

        <footer class="modal-footer detail-footer">
          <button
            type="button"
            class="btn btn-danger-ghost"
            [disabled]="deleting()"
            (click)="confirmingDelete.set(true)"
          >
            Excluir
          </button>

          <div class="footer-right">
            <button type="button" class="btn btn-secondary" (click)="close.emit()">
              Fechar
            </button>
            <button type="button" class="btn btn-primary" (click)="edit.emit(receita())">
              Editar receita
            </button>
          </div>
        </footer>
      </section>
    </div>
  `,
  styles: `
    .detail-badges {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 8px;
    }

    .detail-id {
      font-size: 12.5px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }

    .detail-body {
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .detail-title {
      font-family: var(--font-serif);
      font-size: clamp(25px, 3vw, 31px);
      font-weight: 600;
      line-height: 1.2;
      color: var(--ink);
    }

    .delete-confirm {
      padding: 14px 16px;
      border-radius: var(--radius-md);
      background-color: var(--danger-soft);
      border: 1px solid #fecdca;
      color: var(--danger);
      display: flex;
      flex-direction: column;
      gap: 12px;
      font-size: 13.5px;
    }

    .delete-confirm-actions {
      display: flex;
      justify-content: flex-end;
      gap: 8px;
    }

    .detail-section {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .section-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .section-title {
      font-size: 12px;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--ink-muted);
    }

    .section-meta {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .checked-progress {
      font-size: 12.5px;
      color: var(--sage);
      font-weight: 500;
    }

    .ingredients-list {
      list-style: none;
      margin: 0;
      padding: 0;
      display: grid;
      gap: 8px;
    }

    .ingredient-check {
      display: flex;
      align-items: center;
      gap: 12px;
      padding: 10px 12px;
      border-radius: var(--radius-sm);
      background-color: var(--bg);
      border: 1px solid var(--border);
      cursor: pointer;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .ingredient-check:hover {
      background-color: var(--surface-subtle);
    }

    .ingredient-check input {
      position: absolute;
      opacity: 0;
      width: 0;
      height: 0;
    }

    .checkmark {
      width: 18px;
      height: 18px;
      border-radius: 5px;
      border: 1.5px solid var(--border-strong);
      background-color: var(--surface);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      color: transparent;
      flex-shrink: 0;
      transition: background-color 140ms ease, border-color 140ms ease;
    }

    .ingredient-check.is-checked .checkmark {
      background-color: var(--sage);
      border-color: var(--sage);
      color: #ffffff;
    }

    .ingredient-check.is-checked .ingredient-text {
      color: var(--ink-muted);
      text-decoration: line-through;
    }

    .tutorial-text {
      font-size: 15px;
      line-height: 1.72;
      color: var(--ink-secondary);
      white-space: pre-line;
      padding: 16px;
      background-color: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
    }

    .detail-footer {
      justify-content: space-between;
    }

    .footer-right {
      display: flex;
      align-items: center;
      gap: 10px;
    }
  `,
})
export class ReceitaDetailModalComponent {
  private readonly toast = inject(ToastService);

  readonly receita = input.required<Receita>();
  readonly deleting = input(false);

  readonly close = output<void>();
  readonly edit = output<Receita>();
  readonly confirmDelete = output<number>();

  protected readonly confirmingDelete = signal(false);
  private readonly checkedIndices = signal<Set<number>>(new Set());

  protected readonly formattedDuration = computed(() =>
    formatDuration(this.receita().duracaoDoPreparoMinutos)
  );

  protected readonly checkedCount = computed(() => this.checkedIndices().size);

  constructor() {
    effect(() => {
      this.receita().id;
      this.checkedIndices.set(new Set());
      this.confirmingDelete.set(false);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (!this.deleting()) {
      this.close.emit();
    }
  }

  protected isChecked(index: number): boolean {
    return this.checkedIndices().has(index);
  }

  protected toggleIngredient(index: number): void {
    this.checkedIndices.update((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }

  protected async copyIngredients(): Promise<void> {
    const text = this.receita().ingredientes.map((item) => `- ${item}`).join('\n');
    try {
      await navigator.clipboard.writeText(text);
      this.toast.success('Lista de ingredientes copiada.');
    } catch {
      this.toast.error('Não foi possível copiar para a área de transferência.');
    }
  }
}

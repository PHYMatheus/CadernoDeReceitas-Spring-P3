import { Component, computed, input, output } from '@angular/core';
import { formatDuration, Receita } from '../../models/receita.model';

@Component({
  selector: 'app-receita-card',
  standalone: true,
  template: `
    <article
      class="recipe-card"
      tabindex="0"
      role="button"
      [attr.aria-label]="'Abrir receita ' + receita().nome"
      (click)="view.emit(receita())"
      (keydown.enter)="view.emit(receita())"
      (keydown.space)="$event.preventDefault(); view.emit(receita())"
    >
      <div class="card-top">
        <span class="badge badge-accent">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {{ formattedDuration() }}
        </span>

        <span class="ingredient-count">
          {{ receita().ingredientes.length }}
          {{ receita().ingredientes.length === 1 ? 'ingrediente' : 'ingredientes' }}
        </span>
      </div>

      <h2 class="card-title">{{ receita().nome }}</h2>

      <div class="ingredient-chips" aria-label="Principais ingredientes">
        @for (item of previewIngredients(); track $index) {
          <span class="chip">{{ item }}</span>
        }
        @if (extraIngredientsCount() > 0) {
          <span class="chip chip-more">+{{ extraIngredientsCount() }}</span>
        }
      </div>

      <p class="card-excerpt">{{ receita().tutorialPreparo }}</p>

      <div class="card-footer">
        <span class="read-link">
          Ler preparo
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>

        <div class="card-actions" (click)="$event.stopPropagation()">
          <button
            type="button"
            class="btn btn-ghost btn-icon"
            title="Editar receita"
            [attr.aria-label]="'Editar ' + receita().nome"
            (click)="edit.emit(receita())"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
            </svg>
          </button>

          <button
            type="button"
            class="btn btn-danger-ghost btn-icon"
            title="Excluir receita"
            [attr.aria-label]="'Excluir ' + receita().nome"
            (click)="remove.emit(receita())"
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9">
              <path d="M3 6h18" />
              <path d="M8 6V4h8v2" />
              <path d="M19 6l-1 14H6L5 6" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  `,
  styles: `
    .recipe-card {
      background-color: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius-md);
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      cursor: pointer;
      box-shadow: var(--shadow-xs);
      transition: transform 160ms ease, border-color 160ms ease, box-shadow 160ms ease;
    }

    .recipe-card:hover {
      transform: translateY(-2px);
      border-color: var(--border-strong);
      box-shadow: var(--shadow-sm);
    }

    .card-top {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }

    .ingredient-count {
      font-size: 12.5px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
    }

    .card-title {
      font-family: var(--font-serif);
      font-size: 21px;
      font-weight: 600;
      line-height: 1.25;
      color: var(--ink);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .ingredient-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .chip {
      font-size: 12px;
      color: var(--ink-secondary);
      background-color: var(--bg);
      border: 1px solid var(--border);
      border-radius: var(--radius-full);
      padding: 3px 9px;
      max-width: 170px;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
    }

    .chip-more {
      color: var(--ink-muted);
      font-weight: 500;
    }

    .card-excerpt {
      font-size: 13.5px;
      line-height: 1.55;
      color: var(--ink-secondary);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
      flex: 1;
    }

    .card-footer {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-top: 12px;
      margin-top: 2px;
      border-top: 1px solid var(--surface-subtle);
    }

    .read-link {
      display: inline-flex;
      align-items: center;
      gap: 5px;
      font-size: 13px;
      font-weight: 500;
      color: var(--accent);
    }

    .recipe-card:hover .read-link svg {
      transform: translateX(2px);
      transition: transform 150ms ease;
    }

    .card-actions {
      display: flex;
      align-items: center;
      gap: 2px;
    }
  `,
})
export class ReceitaCardComponent {
  readonly receita = input.required<Receita>();

  readonly view = output<Receita>();
  readonly edit = output<Receita>();
  readonly remove = output<Receita>();

  protected readonly formattedDuration = computed(() =>
    formatDuration(this.receita().duracaoDoPreparoMinutos)
  );

  protected readonly previewIngredients = computed(() =>
    this.receita().ingredientes.slice(0, 3)
  );

  protected readonly extraIngredientsCount = computed(() =>
    Math.max(0, this.receita().ingredientes.length - 3)
  );
}

import { Component, computed, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { debounceTime, distinctUntilChanged, Subject } from 'rxjs';
import { ReceitaCardComponent } from './components/receita-card/receita-card.component';
import { ReceitaDetailModalComponent } from './components/receita-detail-modal/receita-detail-modal.component';
import {
  ReceitaFormModalComponent,
  ReceitaFormSubmitEvent,
} from './components/receita-form-modal/receita-form-modal.component';
import { ToastContainerComponent } from './components/toast/toast-container.component';
import { Receita, ReceitaSortOption } from './models/receita.model';
import { extractApiErrorMessage, ReceitaService } from './services/receita.service';
import { ToastService } from './services/toast.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    ReceitaCardComponent,
    ReceitaDetailModalComponent,
    ReceitaFormModalComponent,
    ToastContainerComponent,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App implements OnInit {
  private readonly receitaService = inject(ReceitaService);
  private readonly toast = inject(ToastService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  protected readonly receitas = signal<Receita[]>([]);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);

  protected readonly searchTerm = signal('');
  protected readonly sort = signal<ReceitaSortOption>('nome,asc');
  protected readonly page = signal(0);
  protected readonly pageSize = signal(9);
  protected readonly totalElements = signal(0);
  protected readonly totalPages = signal(0);

  protected readonly selectedReceita = signal<Receita | null>(null);
  protected readonly formModalOpen = signal(false);
  protected readonly editingReceita = signal<Receita | null>(null);
  protected readonly formSubmitting = signal(false);
  protected readonly formApiError = signal<string | null>(null);

  protected readonly pendingDelete = signal<Receita | null>(null);
  protected readonly deleting = signal(false);

  protected readonly skeletonItems = [1, 2, 3, 4, 5, 6];

  protected readonly pageNumbers = computed(() => {
    const total = this.totalPages();
    const current = this.page();
    if (total <= 1) {
      return [];
    }
    const start = Math.max(0, current - 2);
    const end = Math.min(total - 1, start + 4);
    const adjustedStart = Math.max(0, end - 4);
    const pages: number[] = [];
    for (let i = adjustedStart; i <= end; i++) {
      pages.push(i);
    }
    return pages;
  });

  protected readonly rangeSummary = computed(() => {
    const total = this.totalElements();
    if (total === 0) {
      return '';
    }
    const start = this.page() * this.pageSize() + 1;
    const end = Math.min(total, start + this.receitas().length - 1);
    return `Mostrando ${start}–${end} de ${total} ${total === 1 ? 'receita' : 'receitas'}`;
  });

  constructor() {
    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.searchTerm.set(term);
        this.page.set(0);
        this.loadReceitas();
      });
  }

  ngOnInit(): void {
    this.loadReceitas();
  }

  protected loadReceitas(): void {
    this.loading.set(true);
    this.loadError.set(null);

    this.receitaService
      .listar({
        nome: this.searchTerm(),
        page: this.page(),
        size: this.pageSize(),
        sort: this.sort(),
      })
      .subscribe({
        next: (res) => {
          this.receitas.set(res.content);
          this.totalElements.set(res.totalElements);
          this.totalPages.set(res.totalPages);
          this.page.set(res.number);
          this.loading.set(false);
        },
        error: (err) => {
          this.loadError.set(extractApiErrorMessage(err));
          this.loading.set(false);
        },
      });
  }

  protected onSearchChange(value: string): void {
    this.searchTerm.set(value);
    this.searchInput$.next(value);
  }

  protected clearSearch(): void {
    this.searchTerm.set('');
    this.page.set(0);
    this.loadReceitas();
  }

  protected onSortChange(value: string): void {
    this.sort.set(value as ReceitaSortOption);
    this.page.set(0);
    this.loadReceitas();
  }

  protected onPageSizeChange(value: string): void {
    const size = Number(value);
    if (Number.isFinite(size) && size > 0) {
      this.pageSize.set(size);
      this.page.set(0);
      this.loadReceitas();
    }
  }

  protected goToPage(targetPage: number): void {
    if (targetPage < 0 || targetPage >= this.totalPages() || targetPage === this.page()) {
      return;
    }
    this.page.set(targetPage);
    this.loadReceitas();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected openCreateModal(): void {
    this.editingReceita.set(null);
    this.formApiError.set(null);
    this.formModalOpen.set(true);
  }

  protected openDetailModal(receita: Receita): void {
    this.selectedReceita.set(receita);
  }

  protected openEditModal(receita: Receita): void {
    this.selectedReceita.set(null);
    this.editingReceita.set(receita);
    this.formApiError.set(null);
    this.formModalOpen.set(true);
  }

  protected closeFormModal(): void {
    this.formModalOpen.set(false);
    this.editingReceita.set(null);
    this.formApiError.set(null);
  }

  protected handleFormSave(event: ReceitaFormSubmitEvent): void {
    this.formSubmitting.set(true);
    this.formApiError.set(null);

    if (event.mode === 'create' && event.createPayload) {
      this.receitaService.criar(event.createPayload).subscribe({
        next: (created) => {
          this.formSubmitting.set(false);
          this.closeFormModal();
          this.toast.success(`"${created.nome}" adicionada ao caderno.`);
          this.page.set(0);
          this.loadReceitas();
        },
        error: (err) => {
          this.formSubmitting.set(false);
          this.formApiError.set(extractApiErrorMessage(err));
        },
      });
      return;
    }

    if (event.mode === 'edit' && event.id !== undefined && event.patchPayload) {
      this.receitaService.atualizar(event.id, event.patchPayload).subscribe({
        next: (updated) => {
          this.formSubmitting.set(false);
          this.closeFormModal();
          this.toast.success(`"${updated.nome}" atualizada.`);
          this.loadReceitas();
        },
        error: (err) => {
          this.formSubmitting.set(false);
          this.formApiError.set(extractApiErrorMessage(err));
        },
      });
    }
  }

  protected requestCardDelete(receita: Receita): void {
    this.pendingDelete.set(receita);
  }

  protected executeDelete(id: number): void {
    this.deleting.set(true);
    this.receitaService.excluir(id).subscribe({
      next: () => {
        this.deleting.set(false);
        this.selectedReceita.set(null);
        this.pendingDelete.set(null);
        this.toast.success('Receita removida do caderno.');

        if (this.receitas().length === 1 && this.page() > 0) {
          this.page.update((p) => p - 1);
        }
        this.loadReceitas();
      },
      error: (err) => {
        this.deleting.set(false);
        this.toast.error(extractApiErrorMessage(err));
      },
    });
  }
}

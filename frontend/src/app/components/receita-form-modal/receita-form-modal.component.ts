import {
  Component,
  computed,
  effect,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import {
  AbstractControl,
  FormArray,
  FormBuilder,
  FormControl,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  Receita,
  ReceitaCreatePayload,
  ReceitaPatchPayload,
} from '../../models/receita.model';

function nonBlankValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value !== 'string' || !value.trim()) {
    return { blank: true };
  }
  return null;
}

function nonEmptyIngredientsValidator(control: AbstractControl): ValidationErrors | null {
  if (!(control instanceof FormArray)) {
    return null;
  }
  const hasValid = control.controls.some(
    (c) => typeof c.value === 'string' && c.value.trim().length > 0
  );
  return hasValid ? null : { emptyIngredients: true };
}

export interface ReceitaFormSubmitEvent {
  mode: 'create' | 'edit';
  id?: number;
  createPayload?: ReceitaCreatePayload;
  patchPayload?: ReceitaPatchPayload;
}

@Component({
  selector: 'app-receita-form-modal',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <div class="modal-backdrop" (click)="handleCancel()">
      <section
        class="modal-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="recipe-form-title"
        (click)="$event.stopPropagation()"
      >
        <header class="modal-header">
          <div>
            <h2 id="recipe-form-title" class="form-modal-title">
              {{ isEditMode() ? 'Editar receita' : 'Nova receita' }}
            </h2>
            <p class="form-modal-subtitle">
              {{
                isEditMode()
                  ? 'Atualize apenas os campos desejados.'
                  : 'Preencha os detalhes para salvar no seu caderno.'
              }}
            </p>
          </div>

          <button
            type="button"
            class="btn btn-ghost btn-icon"
            [disabled]="submitting()"
            (click)="handleCancel()"
            aria-label="Fechar formulário"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </header>

        <form [formGroup]="form" (ngSubmit)="onSubmit()" class="form-container">
          <div class="modal-body form-body">
            @if (apiError()) {
              <div class="alert-banner alert-danger" role="alert">
                {{ apiError() }}
              </div>
            }

            <div class="form-group">
              <label for="receita-nome" class="field-label">Nome da receita</label>
              <input
                id="receita-nome"
                type="text"
                formControlName="nome"
                class="field-input"
                [class.is-invalid]="showFieldError('nome')"
                placeholder="Ex.: Bolo de Cenoura com Chocolate"
                autocomplete="off"
              />
              @if (showFieldError('nome')) {
                <p class="field-error">Informe o nome da receita.</p>
              }
            </div>

            <div class="form-group">
              <label for="receita-duracao" class="field-label">Tempo de preparo (minutos)</label>
              <div class="duration-row">
                <input
                  id="receita-duracao"
                  type="number"
                  min="1"
                  max="1440"
                  step="any"
                  formControlName="duracaoDoPreparoMinutos"
                  class="field-input duration-input"
                  [class.is-invalid]="showFieldError('duracaoDoPreparoMinutos')"
                  placeholder="30"
                />
                <div class="duration-presets" aria-label="Atalhos de tempo">
                  @for (preset of durationPresets; track preset.minutes) {
                    <button
                      type="button"
                      class="preset-pill"
                      [class.is-active]="form.controls.duracaoDoPreparoMinutos.value === preset.minutes"
                      (click)="setDuration(preset.minutes)"
                    >
                      {{ preset.label }}
                    </button>
                  }
                </div>
              </div>
              @if (showFieldError('duracaoDoPreparoMinutos')) {
                @if (form.controls.duracaoDoPreparoMinutos.hasError('max')) {
                  <p class="field-error">O tempo máximo permitido é 1.440 minutos (24 horas).</p>
                } @else {
                  <p class="field-error">Informe uma duração maior que zero.</p>
                }
              } @else {
                <p class="field-hint">Limite máximo permitido: 1.440 minutos (24 horas).</p>
              }
            </div>

            <div class="form-group">
              <div class="ingredients-header">
                <label class="field-label">Ingredientes</label>
                <button type="button" class="btn btn-ghost btn-sm" (click)="addIngredient()">
                  + Adicionar item
                </button>
              </div>

              <div formArrayName="ingredientes" class="ingredients-editor">
                @for (ctrl of ingredientesArray.controls; track $index) {
                  <div class="ingredient-row">
                    <span class="ingredient-index" aria-hidden="true">{{ $index + 1 }}.</span>
                    <input
                      type="text"
                      [formControlName]="$index"
                      class="field-input"
                      [class.is-invalid]="submitted() && ctrl.invalid"
                      placeholder="Ex.: 2 xícaras de farinha de trigo"
                      (keydown.enter)="onIngredientEnter($event, $index)"
                      (paste)="onIngredientPaste($event, $index)"
                    />
                    <button
                      type="button"
                      class="btn btn-ghost btn-icon remove-btn"
                      [disabled]="ingredientesArray.length === 1"
                      (click)="removeIngredient($index)"
                      [attr.aria-label]="'Remover ingrediente ' + ($index + 1)"
                      title="Remover ingrediente"
                    >
                      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M18 6 6 18M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                }
              </div>

              @if (submitted() && ingredientesArray.invalid) {
                <p class="field-error">Adicione pelo menos 1 ingrediente e evite linhas em branco.</p>
              } @else {
                <p class="field-hint">Pressione Enter para adicionar o próximo ou cole uma lista com várias linhas.</p>
              }
            </div>

            <div class="form-group">
              <label for="receita-tutorial" class="field-label">Modo de preparo</label>
              <textarea
                id="receita-tutorial"
                rows="5"
                formControlName="tutorialPreparo"
                class="field-textarea"
                [class.is-invalid]="showFieldError('tutorialPreparo')"
                placeholder="Descreva o passo a passo do preparo..."
              ></textarea>
              @if (showFieldError('tutorialPreparo')) {
                <p class="field-error">Descreva o modo de preparo.</p>
              }
            </div>
          </div>

          <footer class="modal-footer">
            <button
              type="button"
              class="btn btn-secondary"
              [disabled]="submitting()"
              (click)="handleCancel()"
            >
              Cancelar
            </button>
            <button type="submit" class="btn btn-accent" [disabled]="submitting()">
              @if (submitting()) {
                Salvando...
              } @else {
                {{ isEditMode() ? 'Salvar alterações' : 'Cadastrar receita' }}
              }
            </button>
          </footer>
        </form>
      </section>
    </div>
  `,
  styles: `
    .form-modal-title {
      font-family: var(--font-serif);
      font-size: 24px;
      font-weight: 600;
      line-height: 1.2;
    }

    .form-modal-subtitle {
      margin-top: 3px;
      font-size: 13px;
      color: var(--ink-muted);
    }

    .form-container {
      display: flex;
      flex-direction: column;
      min-height: 0;
      flex: 1;
    }

    .form-body {
      display: flex;
      flex-direction: column;
      gap: 20px;
    }

    .duration-row {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .duration-input {
      width: 120px;
      font-variant-numeric: tabular-nums;
    }

    .duration-presets {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .preset-pill {
      padding: 6px 10px;
      border-radius: var(--radius-full);
      border: 1px solid var(--border);
      background-color: var(--bg);
      font-size: 12.5px;
      color: var(--ink-secondary);
      transition: all 140ms ease;
    }

    .preset-pill:hover {
      border-color: var(--border-strong);
      background-color: var(--surface-subtle);
    }

    .preset-pill.is-active {
      background-color: var(--accent-soft);
      border-color: var(--accent);
      color: var(--accent);
      font-weight: 500;
    }

    .ingredients-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 6px;
    }

    .ingredients-header .field-label {
      margin-bottom: 0;
    }

    .ingredients-editor {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .ingredient-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .ingredient-index {
      width: 22px;
      text-align: right;
      font-size: 12.5px;
      color: var(--ink-muted);
      font-variant-numeric: tabular-nums;
      flex-shrink: 0;
    }

    .remove-btn {
      flex-shrink: 0;
      color: var(--ink-muted);
    }

    .field-textarea {
      resize: vertical;
      min-height: 112px;
      line-height: 1.55;
    }
  `,
})
export class ReceitaFormModalComponent {
  private readonly fb = inject(FormBuilder);

  readonly receita = input<Receita | null>(null);
  readonly submitting = input(false);
  readonly apiError = input<string | null>(null);

  readonly cancel = output<void>();
  readonly save = output<ReceitaFormSubmitEvent>();

  protected readonly submitted = signal(false);
  protected readonly isEditMode = computed(() => this.receita() !== null);

  protected readonly durationPresets = [
    { label: '15 min', minutes: 15 },
    { label: '30 min', minutes: 30 },
    { label: '45 min', minutes: 45 },
    { label: '1h', minutes: 60 },
    { label: '2h', minutes: 120 },
  ];

  protected readonly form = this.fb.group({
    nome: this.fb.nonNullable.control('', [nonBlankValidator]),
    duracaoDoPreparoMinutos: this.fb.control<number | null>(30, [
      Validators.required,
      Validators.min(0.1),
      Validators.max(1440),
    ]),
    ingredientes: this.fb.array<FormControl<string>>(
      [this.createIngredientControl('')],
      [nonEmptyIngredientsValidator]
    ),
    tutorialPreparo: this.fb.nonNullable.control('', [nonBlankValidator]),
  });

  protected get ingredientesArray(): FormArray<FormControl<string>> {
    return this.form.controls.ingredientes;
  }

  constructor() {
    effect(() => {
      const current = this.receita();
      this.submitted.set(false);
      this.resetFormWith(current);
    });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.handleCancel();
  }

  protected handleCancel(): void {
    if (!this.submitting()) {
      this.cancel.emit();
    }
  }

  protected showFieldError(field: 'nome' | 'duracaoDoPreparoMinutos' | 'tutorialPreparo'): boolean {
    const control = this.form.controls[field];
    return control.invalid && (control.touched || this.submitted());
  }

  protected setDuration(minutes: number): void {
    this.form.controls.duracaoDoPreparoMinutos.setValue(minutes);
    this.form.controls.duracaoDoPreparoMinutos.markAsTouched();
  }

  protected addIngredient(value = ''): void {
    this.ingredientesArray.push(this.createIngredientControl(value));
  }

  protected removeIngredient(index: number): void {
    if (this.ingredientesArray.length > 1) {
      this.ingredientesArray.removeAt(index);
    }
  }

  protected onIngredientEnter(event: Event, index: number): void {
    event.preventDefault();
    if (index === this.ingredientesArray.length - 1) {
      this.addIngredient();
    }
    setTimeout(() => {
      const inputs = document.querySelectorAll<HTMLInputElement>(
        '.ingredients-editor input.field-input'
      );
      inputs[index + 1]?.focus();
    });
  }

  protected onIngredientPaste(event: ClipboardEvent, index: number): void {
    const text = event.clipboardData?.getData('text') ?? '';
    const lines = text
      .split(/\r?\n/)
      .map((line) => line.replace(/^[-•*\d.)\s]+/, '').trim())
      .filter(Boolean);

    if (lines.length <= 1) {
      return;
    }

    event.preventDefault();
    this.ingredientesArray.at(index).setValue(lines[0]);
    for (let i = 1; i < lines.length; i++) {
      this.ingredientesArray.insert(index + i, this.createIngredientControl(lines[i]));
    }
  }

  protected onSubmit(): void {
    this.submitted.set(true);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const nome = this.form.controls.nome.value.trim();
    const duracao = Number(this.form.controls.duracaoDoPreparoMinutos.value);
    const ingredientes = this.ingredientesArray.controls
      .map((c) => c.value.trim())
      .filter(Boolean);
    const tutorialPreparo = this.form.controls.tutorialPreparo.value.trim();

    if (ingredientes.length === 0) {
      return;
    }

    const existing = this.receita();
    if (!existing) {
      this.save.emit({
        mode: 'create',
        createPayload: {
          nome,
          duracaoDoPreparoMinutos: duracao,
          ingredientes,
          tutorialPreparo,
        },
      });
      return;
    }

    const patchPayload: ReceitaPatchPayload = {};
    if (nome !== existing.nome) {
      patchPayload.nome = nome;
    }
    if (duracao !== existing.duracaoDoPreparoMinutos) {
      patchPayload.duracaoDoPreparoMinutos = duracao;
    }
    if (!this.sameStringList(ingredientes, existing.ingredientes)) {
      patchPayload.ingredientes = ingredientes;
    }
    if (tutorialPreparo !== existing.tutorialPreparo) {
      patchPayload.tutorialPreparo = tutorialPreparo;
    }

    if (Object.keys(patchPayload).length === 0) {
      this.cancel.emit();
      return;
    }

    this.save.emit({
      mode: 'edit',
      id: existing.id,
      patchPayload,
    });
  }

  private createIngredientControl(value: string): FormControl<string> {
    return this.fb.nonNullable.control(value, [nonBlankValidator]);
  }

  private resetFormWith(receita: Receita | null): void {
    while (this.ingredientesArray.length > 0) {
      this.ingredientesArray.removeAt(0);
    }

    if (receita) {
      this.form.controls.nome.setValue(receita.nome);
      this.form.controls.duracaoDoPreparoMinutos.setValue(receita.duracaoDoPreparoMinutos);
      this.form.controls.tutorialPreparo.setValue(receita.tutorialPreparo);
      const items = receita.ingredientes.length > 0 ? receita.ingredientes : [''];
      items.forEach((item) => this.ingredientesArray.push(this.createIngredientControl(item)));
    } else {
      this.form.controls.nome.setValue('');
      this.form.controls.duracaoDoPreparoMinutos.setValue(30);
      this.form.controls.tutorialPreparo.setValue('');
      this.ingredientesArray.push(this.createIngredientControl(''));
    }

    this.form.markAsPristine();
    this.form.markAsUntouched();
  }

  private sameStringList(a: string[], b: string[]): boolean {
    return a.length === b.length && a.every((item, idx) => item === b[idx]);
  }
}

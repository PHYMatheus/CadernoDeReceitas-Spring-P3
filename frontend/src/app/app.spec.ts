import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../environments/environment';
import { App } from './app';
import { PageResponse, Receita, formatDuration } from './models/receita.model';

describe('App', () => {
  let httpMock: HttpTestingController;

  const mockPage: PageResponse<Receita> = {
    content: [
      {
        id: 1,
        nome: 'Bolo de Cenoura',
        duracaoDoPreparoMinutos: 65,
        ingredientes: ['3 cenouras médias', '4 ovos', '2 xícaras de açúcar'],
        tutorialPreparo: 'Bata tudo no liquidificador e asse a 180°C.',
      },
    ],
    totalElements: 1,
    totalPages: 1,
    number: 0,
    size: 9,
    first: true,
    last: true,
    empty: false,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should create the app and load recipes on init', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiUrl}?page=0&size=9&sort=nome,asc`);
    expect(req.request.method).toBe('GET');
    req.flush(mockPage);

    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('Caderno de Receitas');
    expect(compiled.textContent).toContain('Bolo de Cenoura');
    expect(compiled.textContent).toContain('1h 5min');
  });

  it('should open the create recipe modal when clicking Nova receita', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();

    const req = httpMock.expectOne(`${environment.apiUrl}?page=0&size=9&sort=nome,asc`);
    req.flush({ ...mockPage, content: [], totalElements: 0, totalPages: 0, empty: true });
    fixture.detectChanges();

    const button = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll('button')
    ).find((b) => b.textContent?.includes('Nova receita'));

    expect(button).toBeTruthy();
    button?.click();
    fixture.detectChanges();

    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Cadastrar receita');
  });

  it('should format recipe durations consistently', () => {
    expect(formatDuration(15)).toBe('15 min');
    expect(formatDuration(60)).toBe('1h');
    expect(formatDuration(90)).toBe('1h 30min');
    expect(formatDuration(1440)).toBe('24h');
  });
});

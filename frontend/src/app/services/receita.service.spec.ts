import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { environment } from '../../environments/environment';
import { extractApiErrorMessage, ReceitaService } from './receita.service';

describe('ReceitaService', () => {
  let service: ReceitaService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ReceitaService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should request paginated recipes with optional name filter', () => {
    service.listar({ nome: 'bolo', page: 1, size: 6, sort: 'nome,desc' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}?nome=bolo&page=1&size=6&sort=nome,desc`);
    expect(req.request.method).toBe('GET');
    req.flush({
      content: [],
      totalElements: 0,
      totalPages: 0,
      number: 1,
      size: 6,
      first: false,
      last: true,
      empty: true,
    });
  });

  it('should send PATCH when updating a recipe', () => {
    service.atualizar(4, { nome: 'Bolo Especial' }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/4`);
    expect(req.request.method).toBe('PATCH');
    expect(req.request.body).toEqual({ nome: 'Bolo Especial' });
    req.flush({
      id: 4,
      nome: 'Bolo Especial',
      duracaoDoPreparoMinutos: 40,
      ingredientes: ['Ovos'],
      tutorialPreparo: 'Assar.',
    });
  });

  it('should extract friendly API error messages', () => {
    const err422 = new HttpErrorResponse({ status: 422, error: {} });
    const errNetwork = new HttpErrorResponse({ status: 0 });
    const errDetail = new HttpErrorResponse({
      status: 400,
      error: { detail: 'Campo nome inválido' },
    });

    expect(extractApiErrorMessage(err422)).toContain('1.440 minutos');
    expect(extractApiErrorMessage(errNetwork)).toContain('porta 8080');
    expect(extractApiErrorMessage(errDetail)).toBe('Campo nome inválido');
  });
});

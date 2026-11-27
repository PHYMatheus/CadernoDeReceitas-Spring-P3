import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  PageResponse,
  Receita,
  ReceitaCreatePayload,
  ReceitaPatchPayload,
} from '../models/receita.model';

export interface ListarReceitasParams {
  nome?: string;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class ReceitaService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  listar(params: ListarReceitasParams = {}): Observable<PageResponse<Receita>> {
    let httpParams = new HttpParams();

    if (params.nome?.trim()) {
      httpParams = httpParams.set('nome', params.nome.trim());
    }
    if (params.page !== undefined) {
      httpParams = httpParams.set('page', String(params.page));
    }
    if (params.size !== undefined) {
      httpParams = httpParams.set('size', String(params.size));
    }
    if (params.sort) {
      httpParams = httpParams.set('sort', params.sort);
    }

    return this.http.get<PageResponse<Receita>>(this.baseUrl, { params: httpParams });
  }

  buscarPorId(id: number): Observable<Receita> {
    return this.http.get<Receita>(`${this.baseUrl}/${id}`);
  }

  criar(payload: ReceitaCreatePayload): Observable<Receita> {
    return this.http.post<Receita>(this.baseUrl, payload);
  }

  atualizar(id: number, payload: ReceitaPatchPayload): Observable<Receita> {
    return this.http.patch<Receita>(`${this.baseUrl}/${id}`, payload);
  }

  excluir(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}

export function extractApiErrorMessage(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) {
      return 'Não foi possível conectar à API. Verifique se o servidor Spring Boot está rodando na porta 8080.';
    }

    const body = err.error;
    if (body && typeof body === 'object') {
      if (typeof body.detail === 'string' && body.detail.trim()) {
        return body.detail;
      }
      if (typeof body.message === 'string' && body.message.trim()) {
        return body.message;
      }
      if (typeof body.error === 'string' && body.error.trim() && err.status >= 400) {
        if (err.status === 404) {
          return 'Receita não encontrada.';
        }
        if (err.status === 422) {
          return 'O tempo de preparo excede o limite máximo de 1.440 minutos (24 horas).';
        }
      }
    }

    if (typeof body === 'string' && body.trim()) {
      return body;
    }

    if (err.status === 400) {
      return 'Dados inválidos. Revise os campos obrigatórios e tente novamente.';
    }
    if (err.status === 404) {
      return 'Receita não encontrada.';
    }
    if (err.status === 422) {
      return 'Uma receita pode ter no máximo 1.440 minutos (24 horas).';
    }
  }

  return 'Ocorreu um erro inesperado ao processar a solicitação.';
}

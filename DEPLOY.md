# Guia de Publicação em Produção

Arquitetura configurada para máximo desempenho no navegador:

- **Frontend (Angular)** na **Vercel** ou **Cloudflare Pages** (arquivos estáticos servidos via CDN global).
- **Backend (Spring Boot) + PostgreSQL** no **Railway** ou **Fly.io** (usando o `Dockerfile` na raiz).

---

## 1. Subir o Backend + PostgreSQL (Railway)

1. Faça push do repositório para o GitHub.
2. Crie um projeto no **Railway** conectado ao repositório e adicione um banco **PostgreSQL** no mesmo projeto.
3. No serviço do **Backend** (que detectará o `Dockerfile` da raiz automaticamente), configure as variáveis de ambiente:

   ```env
   SPRING_DATASOURCE_URL=jdbc:postgresql://${{Postgres.PGHOST}}:${{Postgres.PGPORT}}/${{Postgres.PGDATABASE}}
   SPRING_DATASOURCE_USERNAME=${{Postgres.PGUSER}}
   SPRING_DATASOURCE_PASSWORD=${{Postgres.PGPASSWORD}}
   JPA_DDL_AUTO=update
   CORS_ALLOWED_ORIGINS=https://*.vercel.app,https://*.pages.dev
   ```

4. Em **Settings → Networking**, gere o domínio público da API (ex.: `https://caderno-receitas-api.up.railway.app`).
5. Teste acessando `https://SUA-API/actuator/health` (deve retornar `{"status":"UP"}`) e `https://SUA-API/receitas`.

> **Alternativa (Fly.io):** rode `fly launch` na raiz, crie um Postgres com `fly postgres create` e defina as mesmas variáveis via `fly secrets set`.

---

## 2. Apontar o Frontend para a API

Edite [`frontend/src/environments/environment.ts`](frontend/src/environments/environment.ts) com a URL pública gerada no passo anterior:

```ts
export const environment = {
  apiUrl: 'https://SUA-API.up.railway.app/receitas',
};
```

Faça commit e push dessa alteração.

*(Em desenvolvimento local, o `ng serve` continua usando `environment.development.ts` com `/receitas` e `proxy.conf.json` normalmente.)*

---

## 3. Publicar o Frontend (Vercel ou Cloudflare Pages)

### Opção A — Vercel (recomendada)
1. Importe o repositório na **Vercel**.
2. Em **Root Directory**, selecione `frontend`.
3. O arquivo [`frontend/vercel.json`](frontend/vercel.json) já configura `buildCommand`, `outputDirectory` e rotas SPA.
4. Clique em **Deploy**.

### Opção B — Cloudflare Pages
1. Conecte o repositório no **Cloudflare Pages**.
2. Configure:
   - **Root directory:** `frontend`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist/frontend/browser`
3. O arquivo [`frontend/public/_redirects`](frontend/public/_redirects) já garante o roteamento SPA.

---

## 4. Conectar um Domínio Próprio

1. **Frontend:** adicione seu domínio (ex.: `receitas.seudominio.com.br` ou `seudominio.com.br`) no painel da **Vercel** ou **Cloudflare Pages** e aponte os registros DNS (`A` ou `CNAME`) indicados pela plataforma.
2. **Backend (opcional, recomendado para ficar profissional):** adicione `api.seudominio.com.br` como domínio customizado no **Railway/Fly.io**, atualize `apiUrl` em `environment.ts` para `https://api.seudominio.com.br/receitas` e faça novo deploy do frontend.
3. **CORS no Backend:** atualize a variável `CORS_ALLOWED_ORIGINS` no Railway/Fly.io com o domínio exato do seu site:
   ```env
   CORS_ALLOWED_ORIGINS=https://seudominio.com.br,https://www.seudominio.com.br
   ```

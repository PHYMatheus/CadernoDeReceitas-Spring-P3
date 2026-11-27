# Caderno de Receitas — Frontend (Angular)

Interface web minimalista construída em **Angular** para consumir a API REST Spring Boot (`/receitas`).

## Funcionalidades

- Listagem em grade responsiva com paginação (`page`, `size`), ordenação (`nome`, `duracaoDoPreparoMinutos`) e busca por nome com debounce.
- Visualização completa da receita em modal de leitura, com checklist interativo de ingredientes e cópia rápida da lista.
- Cadastro (`POST /receitas`) e edição parcial (`PATCH /receitas/{id}`) com validação reativa alinhada às regras da API (tempo entre 1 e 1.440 minutos, ingredientes não vazios, suporte a colagem em múltiplas linhas).
- Exclusão segura (`DELETE /receitas/{id}`) com confirmação no próprio modal e notificações discretas.

## Como executar

1. Inicie o backend Spring Boot na porta `8080` (na raiz do repositório):

   ```bash
   ./mvnw spring-boot:run
   ```

2. Em outro terminal, entre na pasta `frontend` e inicie o servidor Angular (com proxy configurado em `proxy.conf.json` para `/receitas` -> `http://localhost:8080`):

   ```bash
   cd frontend
   npm install
   npm start
   ```

3. Acesse `http://localhost:4200`.

> No Windows PowerShell, caso a política de execução bloqueie `npm.ps1`, utilize `npm.cmd start`, `npm.cmd run build` e `npm.cmd test`.

## Build e testes

```bash
npm run build
npm test -- --watch=false
```

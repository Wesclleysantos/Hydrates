# Hydrates

Sistema web para acompanhar a hidratação diária. O repositório contém uma API em FastAPI, persistência MySQL e uma aplicação web React com TypeScript e Vite.

## Funcionalidades

- Cadastro, login JWT e edição do perfil.
- Registro de consumo, metas e progresso diário.
- Histórico, conquistas e configurações de hidratação.
- Cadastro e remoção de bebidas personalizadas.
- Lembretes por notificações do navegador enquanto a aplicação estiver aberta.

## Requisitos

- Python 3.10 ou superior.
- Node.js 20 ou superior e npm.
- MySQL 8 ou compatível, com um banco criado para o Hydrates.

## Executar localmente

### API

No terminal, a partir da raiz do repositório:

```powershell
cd backend
python -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edite `backend/.env` com os dados do MySQL local e configure `JWT_SECRET_KEY` para um valor aleatório. Com o banco disponível, aplique as migrações e inicie a API:

```powershell
python migrate.py
uvicorn app.main:app --reload
```

A API fica em `http://localhost:8000`; a documentação interativa fica em `http://localhost:8000/docs`.

### Frontend

Em outro terminal, na raiz do repositório:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
npm run dev
```

Abra `http://localhost:5173`. `VITE_API_URL` deve apontar para a raiz da API, sem acrescentar uma rota específica.

### Aplicativo Android e iOS

O app Expo fica em `mobile/` e mantém o frontend web atual separado. Ele usa Expo Router e TypeScript e oferece suporte ao Android, iOS e web.

```powershell
cd mobile
npm ci
Copy-Item .env.example .env
npm start
```

No Expo Go, leia o QR code com o aparelho. Para executar em Android/iOS, use `npm run android` ou `npm run ios` com o emulador/dispositivo configurado. O desenvolvimento e a compilação local de iOS nativo requerem macOS; no Windows, use um iPhone com Expo Go ou um serviço de build remoto. `npm run web` inicia a versão web do app Expo para desenvolvimento; a aplicação web principal continua em `frontend/`.

`EXPO_PUBLIC_API_URL` é a futura URL base para as chamadas do app móvel. O exemplo aponta para o Android Emulator (`10.0.2.2`); em um aparelho físico, use o endereço IP local acessível do computador. Em iOS Simulator, normalmente use `http://localhost:8000`. Use uma URL HTTPS em produção. A integração móvel com a API ainda não foi implementada.

Os identificadores nativos `com.hydrates.mobile` são valores iniciais e devem ser confirmados antes de publicar nas lojas. Os ícones ainda são os assets provisórios do template Expo.

## Variáveis de ambiente

### Frontend

| Variável | Uso | Exemplo local |
| --- | --- | --- |
| `VITE_API_URL` | URL base da API usada pelo Axios | `http://localhost:8000` |

Vite incorpora variáveis `VITE_*` ao bundle durante o build. Não coloque senhas, chaves JWT ou outros segredos no frontend.

### Backend

| Variável | Uso |
| --- | --- |
| `APP_NAME` | Nome da API |
| `APP_ENV` | Ambiente (`development` ou `production`) |
| `APP_DEBUG` | Ativa detalhes de depuração; mantenha `false` em produção |
| `CORS_ORIGINS` | Origens permitidas, separadas por vírgula e sem barra final |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Conexão MySQL |
| `JWT_SECRET_KEY` | Chave privada usada para assinar tokens; gere uma chave forte e exclusiva |
| `JWT_ALGORITHM` | Algoritmo de assinatura JWT (o projeto usa `HS256`) |
| `JWT_EXPIRE_MINUTES` | Duração do token em minutos |

Os arquivos `.env.example` são modelos sem credenciais. Não versionamos `.env` com valores reais.

## Validação

Backend, a partir da pasta `backend/`:

```powershell
python -m pytest -q
```

Frontend, a partir da pasta `frontend/`:

```powershell
npm run build
npm run preview
```

O build de produção fica em `frontend/dist/`. `preview` serve esse build localmente para inspeção.

## Preparar produção

1. Crie um banco MySQL de produção e configure suas credenciais no ambiente do serviço da API; não use o banco local de desenvolvimento.
2. Defina `APP_ENV=production`, `APP_DEBUG=false`, `JWT_SECRET_KEY` com um segredo aleatório exclusivo e `CORS_ORIGINS` com a origem HTTPS pública do frontend. `CORS_ORIGINS` aceita várias origens separadas por vírgula. O padrão do código é somente localhost para desenvolvimento.
3. Use `backend/.env.production.example` como referência para as variáveis da API e `frontend/.env.production.example` para a URL pública da API. Os exemplos contêm placeholders: substitua-os no provedor de hospedagem e não os publique como configuração real.
4. Faça backup do banco antes de executar `python migrate.py` no ambiente de produção.
5. Configure `VITE_API_URL` no ambiente de build do frontend e execute `npm ci && npm run build`. Hospede o conteúdo de `frontend/dist/` em um servidor HTTPS que encaminhe rotas desconhecidas para `index.html` (fallback de SPA necessário ao React Router).
6. Publique a API atrás de HTTPS usando um servidor ASGI, como Uvicorn, conforme o comando de produção do provedor. Não use `--reload` em produção.
7. Confirme o preflight CORS e os fluxos autenticados no domínio publicado. A autenticação atual envia JWT como Bearer e mantém a sessão no `localStorage`; use HTTPS e uma política CSP adequada no host.

Não há provedor de hospedagem, domínio ou serviço MySQL de produção configurado neste repositório. As amostras e orientações deixam esses valores prontos para serem definidos pelo ambiente escolhido, sem incluir credenciais de infraestrutura.

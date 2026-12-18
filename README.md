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

Em outro terminal, na raiz do repositório. As dependências de frontend, mobile e código compartilhado são instaladas juntas pelo workspace npm:

```powershell
npm ci
Copy-Item frontend\.env.example frontend\.env
npm run web:dev
```

Abra `http://localhost:5173`. `VITE_API_URL` deve apontar para a raiz da API, sem acrescentar uma rota específica.

### Aplicativo Android e iOS

O app Expo fica em `mobile/` e mantém o frontend web atual separado. Ele usa Expo Router e TypeScript e oferece suporte ao Android, iOS e web.

```powershell
npm ci
Copy-Item mobile\.env.example mobile\.env
npm run mobile:start
```

No Expo Go, leia o QR code com o aparelho. Para testar em um celular físico, use o procedimento de rede local abaixo. A compilação local de iOS nativo requer macOS. `npm run mobile:web` inicia a versão web do app Expo para desenvolvimento, e a aplicação web principal continua em `frontend/`.

`EXPO_PUBLIC_API_URL` é a URL base usada pelo Axios no app móvel. No aparelho físico, informe o endereço IP local acessível do computador. Use uma URL HTTPS em produção. Login, cadastro, sessão, painel, histórico, metas, conquistas e configurações já consomem os serviços compartilhados com o frontend web. No Android/iOS, os lembretes configurados são agendados como notificações locais do dispositivo. A versão Expo para web pode exigir que a origem local usada pelo Metro esteja permitida em `CORS_ORIGINS` no backend. O frontend web principal continua sendo o Vite em `frontend/`.

#### Expo Go no celular físico

Conecte o celular e o notebook à mesma rede Wi-Fi. Com o MySQL disponível, execute na raiz

```powershell
npm run mobile:device
```

O comando detecta o IPv4 local, inicia ou reutiliza a API na porta 8000 e inicia o Expo Go na porta 8081. Ele gera `mobile/.expo/device-qr.svg`; abra esse arquivo no notebook e escaneie com o celular. A URL `exp://` também aparece no terminal. O IP da API é aplicado apenas a essa execução e `mobile/.env` permanece intacto. A API iniciada pelo comando escuta no IP de rede escolhido.

Se houver várias redes, escolha o IPv4 do Wi-Fi com `npm run mobile:device -- --ip 192.168.100.84`. Para conferir o endereço e os serviços sem iniciá-los, use `npm run mobile:device -- --check`. Use `--clear` para limpar o cache do Expo. `Ctrl+C` encerra o Expo e a API iniciada pelo comando.

No iPhone, permita o acesso à rede local para o Expo Go e use a mesma conta Expo no celular e no terminal se solicitado. No Windows, permita as portas TCP 8000 e 8081 somente para a rede local confiável. Redes de convidados podem impedir a comunicação entre dispositivos. O comando não altera o firewall nem publica a API na internet.

Os identificadores nativos `com.hydrates.mobile` são valores iniciais e devem ser confirmados antes de publicar nas lojas. Os ícones do app usam a identidade de gota do Hydrates; `node mobile/scripts/generate-brand-icons.cjs` os recria sem dependências adicionais.

#### Builds nativos

Os perfis EAS estão em `mobile/eas.json`: `preview` gera APK para instalação interna no Android e build interno para iOS; `simulator` gera um app para iOS Simulator; `production` gera Android App Bundle e build iOS de produção. Para usar, instale o EAS CLI, entre na conta Expo, associe o projeto Hydrates a essa conta e execute `eas build --profile preview --platform android` ou `eas build --profile preview --platform ios` na pasta `mobile/`. Builds iOS para aparelho físico exigem as credenciais e o provisionamento Apple apropriados; o perfil de simulador pode ser instalado somente em um Mac com Xcode.

Antes dos builds de distribuição, confirme que `ios.bundleIdentifier` e `android.package` em `mobile/app.json` estão disponíveis nas lojas e configure `HYDRATES_STORE_IDS_CONFIRMED=true` no ambiente `production` do EAS. Defina `EXPO_PUBLIC_API_URL` com a URL HTTPS pública da API e `EXPO_PUBLIC_PRIVACY_POLICY_URL` com a URL HTTPS da política publicada; não use `localhost`, IP privado ou domínios de exemplo em distribuição. O hook `eas-build-pre-install` bloqueia builds de produção enquanto esses requisitos não forem atendidos. Para testes locais, use a URL de rede acessível pelo aparelho e permita a origem do app na configuração CORS da API. `mobile/.env.production.example` lista as variáveis esperadas.

O texto inicial para as páginas das lojas e os materiais que ainda dependem dos dados reais de publicação estão em `mobile/STORE_LISTING_DRAFT.md`.
O inventário técnico para a política de privacidade está em `mobile/PRIVACY_POLICY_DRAFT.md`; ele tem campos pendentes sobre hospedagem, suporte e retenção.

### Código compartilhado

O workspace `packages/shared` centraliza os tipos da API e os serviços de autenticação e hidratação. Cada app passa sua própria instância Axios para esses serviços, permitindo adaptar autenticação e armazenamento de sessão a cada plataforma.

## Variáveis de ambiente

### Frontend

| Variável | Uso | Exemplo local |
| --- | --- | --- |
| `VITE_API_URL` | URL base da API usada pelo Axios | `http://localhost:8000` |
| `EXPO_PUBLIC_API_URL` | URL base da API usada pelo app Android/iOS | `http://192.168.1.10:8000` local; HTTPS em produção |
| `EXPO_PUBLIC_PRIVACY_POLICY_URL` | URL pública da política de privacidade exibida no app mobile | Definir antes da publicação |
| `HYDRATES_STORE_IDS_CONFIRMED` | Confirma que os identificadores Android/iOS foram verificados nas lojas | `true` somente após a confirmação, no ambiente production do EAS |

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

Os arquivos `.env.example` são modelos sem credenciais. `mobile/.env.production.example` mostra as variáveis esperadas para o app publicado. Configure os valores reais no ambiente `production` do EAS. Não versionamos `.env` com valores reais.

## Validação

Backend, a partir da pasta `backend/`:

```powershell
python -m pytest -q
```

Frontend e app móvel, a partir da raiz do repositório:

```powershell
npm run web:build
npm run web:preview
npm run mobile:typecheck
```

O build de produção fica em `frontend/dist/`. `preview` serve esse build localmente para inspeção.

## Preparar produção

1. Crie um banco MySQL de produção e configure suas credenciais no ambiente do serviço da API; não use o banco local de desenvolvimento.
2. Defina `APP_ENV=production`, `APP_DEBUG=false`, `JWT_SECRET_KEY` com um segredo aleatório exclusivo e `CORS_ORIGINS` com a origem HTTPS pública do frontend. `CORS_ORIGINS` aceita várias origens separadas por vírgula. O padrão do código é somente localhost para desenvolvimento.
3. Use `backend/.env.production.example` como referência para as variáveis da API e `frontend/.env.production.example` para a URL pública da API. Os exemplos contêm placeholders: substitua-os no provedor de hospedagem e não os publique como configuração real.
4. Faça backup do banco antes de executar `python migrate.py` no ambiente de produção.
5. Configure `VITE_API_URL` no ambiente de build do frontend e execute `npm ci && npm run web:build` na raiz. Hospede o conteúdo de `frontend/dist/` em um servidor HTTPS que encaminhe rotas desconhecidas para `index.html` (fallback de SPA necessário ao React Router).
6. Publique a API atrás de HTTPS usando um servidor ASGI, como Uvicorn, conforme o comando de produção do provedor. Não use `--reload` em produção.
7. Confirme o preflight CORS e os fluxos autenticados no domínio publicado. A autenticação atual envia JWT como Bearer e mantém a sessão no `localStorage`; use HTTPS e uma política CSP adequada no host.

Não há provedor de hospedagem, domínio ou serviço MySQL de produção configurado neste repositório. As amostras e orientações deixam esses valores prontos para serem definidos pelo ambiente escolhido, sem incluir credenciais de infraestrutura.

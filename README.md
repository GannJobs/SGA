# SGA — Sistema de Gerenciamento Ambiental

Sistema de gerenciamento ambiental composto por três aplicações:

- **`SGA_Backend/`** — API em Django REST Framework
- **`SGA_Frontend/`** — Painel web em Next.js
- **`APK_SGA/`** — Aplicativo móvel em React Native (Expo)

---

## ⚠️ Aviso importante — Envio de arquivos (S3)

Todo o envio, download e exclusão de anexos (documentos, fotos, assinaturas, logos etc.)
é feito através de um serviço de armazenamento compatível com **S3**, acessado pelo
backend em `Auxiliares/views.py` (funções `_upload_to_s3`, `_deletar_documento_s3` e
`upload_arquivo_s3`).

**Para que o envio de arquivos funcione, é obrigatório configurar um bucket S3 (ou um
serviço compatível) antes de subir o sistema em produção ou testar essas funcionalidades**,
definindo as variáveis abaixo no `.env` do backend:

```env
ID_SYSTEM_S3=<chave/token de autenticação do serviço de arquivos>
ID_SYSTEM_S3_CLIENTS=<identificador(es) de cliente usados pelo serviço>
```

Sem essa configuração, qualquer tela que envolva upload/visualização de anexos
(documentos de solicitação, fotos de fiscalização, logo/assinatura da entidade, laudos,
boletos, etc.) retornará erro.

Outra solução e acessar o django admin e criar um objeto de anexo manualmente, e interagir por lá 
com os processos que precisam de anexos. Os scipts foram configurados para que nenhum documento seja 
obrigatório, assim poderá iniciar a fazer a solicitação.

---

## Pré-requisitos

- Python 3.12+
- Node.js 18+ e npm
- Git

---

## 1. Backend (`SGA_Backend/`)

```bash
cd SGA_Backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Crie o arquivo `.env` a partir do exemplo e preencha os valores:

```bash
cp .env.example .env
```

Variáveis do `.env`:

| Variável | Descrição |
|---|---|
| `DJANGO_SETTINGS_MODULE` | Deixe como `SGA.settings` |
| `DJANGO_DEBUG` | `1` em desenvolvimento, `0` em produção |
| `DJANGO_SECRET_KEY` | Gere uma chave secreta própria (nunca reutilize a de exemplo em produção) |
| `ALLOWED_HOSTS` | Hosts permitidos, separados por vírgula |
| `CSRF_TRUSTED_ORIGINS` | Origens confiáveis para CSRF |
| `CORS_ALLOWED_ORIGINS` | Origem do frontend (ex.: `http://localhost:3000`) |
| `ID_SYSTEM_S3` / `ID_SYSTEM_S3_CLIENTS` | Credenciais do bucket S3 — ver aviso acima |

Rode as migrações e suba o servidor:

```bash
python manage.py migrate
python manage.py createsuperuser   # opcional, cria um usuário admin
python manage.py runserver
```

A API sobe por padrão em `http://localhost:8000`.

> O banco de dados (`db.sqlite3`) não foi incluído neste pacote — ele é criado
> automaticamente pelo comando `migrate` acima.

> Há também dependências de `celery` e `django-celery-beat` no `requirements.txt`,
> usadas apenas para tarefas agendadas em segundo plano. Elas não são necessárias
> para rodar a API principal; só serão precisas se você configurar tarefas periódicas
> (nesse caso é necessário um broker, como Redis).

---

## 2. Frontend (`SGA_Frontend/`)

```bash
cd SGA_Frontend
npm install
cp .env.example .env
```

Preencha o `.env`:

| Variável | Descrição |
|---|---|
| `NEXT_PUBLIC_API_URL` | URL do backend (ex.: `http://localhost:8000/`) |
| `NEXT_PUBLIC_USER_EMAIL` / `NEXT_PUBLIC_USER_PASSWORD` | Credenciais de teste (opcional) |

Rode em desenvolvimento:

```bash
npm run dev
```

Acesse em `http://localhost:3000`. Outros comandos disponíveis: `npm run build` (build
de produção) e `npm run start` (servir o build).

---

## 3. Aplicativo móvel (`APK_SGA/`)

```bash
cd APK_SGA
npm install
cp .env.example .env
```

Preencha o `.env`:

| Variável | Descrição |
|---|---|
| `EXPO_PUBLIC_API_URL` | URL do backend acessível pelo celular/emulador (ex.: um túnel `ngrok`) |
| `EXPO_PUBLIC_USER_EMAIL` / `EXPO_PUBLIC_USER_PASSWORD` | Credenciais de teste (opcional) |

Rode com o Expo:

```bash
npx expo start
```

A partir daí é possível abrir no Android (`npx expo start --android`), iOS
(`npx expo start --ios`) ou navegador (`npx expo start --web`), ou escanear o QR code
com o app Expo Go.

---
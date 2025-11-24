# 🚀 Guia de Deploy Final - Bingo do Rony v2.0 (Corrigido)

Este guia contém as instruções para implantar a versão final e corrigida do Bingo do Rony em um ambiente de produção permanente.

## 📋 **Pré-requisitos**

- Conta no [GitHub](https://github.com)
- Conta no [Netlify](https://netlify.com) (para o Frontend)
- Conta no [Railway.app](https://railway.app) (para o Backend)

## 🎯 **Visão Geral da Arquitetura**

O projeto é dividido em dois subdiretórios:

1.  **`bingo-game-new/`**: O Frontend (React + Vite). Será implantado no **Netlify**.
2.  **`bingo-backend/`**: O Backend (Flask + SocketIO). Será implantado no **Railway.app**.

---

## 📝 **PASSO 1: Preparação do Código (Seu Lado)**

1.  **Faça o download** do arquivo ZIP final que será fornecido.
2.  **Descompacte** o arquivo.
3.  **Crie um novo repositório** no GitHub.
4.  **Faça o upload** de todo o conteúdo do diretório `bingo_game/` para o seu novo repositório.

---

## 🔧 **PASSO 2: Deploy do Backend (Railway.app)**

O backend é responsável pela lógica do jogo, sorteio, chat e persistência de estado.

1.  **Acesse** [railway.app](https://railway.app) e faça login.
2.  **Crie um novo projeto** e selecione **"Deploy from GitHub repo"**.
3.  **Selecione o repositório** que você acabou de criar.
4.  **Configure o Root Directory** para: `bingo-backend`
5.  **Configure as Variáveis de Ambiente** (CRÍTICO):
    - Vá em **Variables** e adicione as seguintes variáveis (copie do arquivo `.env.example` e use valores fortes e únicos):

| Variável | Valor de Exemplo (MUDAR!) | Descrição |
| :--- | :--- | :--- |
| `SECRET_KEY` | `chave-secreta-forte-aqui` | Chave secreta para sessões Flask |
| `ADMIN_PASSWORD` | `SenhaForte@2025!` | Senha para autenticação do organizador |
| `FRONTEND_URL` | `https://seu-site.netlify.app` | **URL do seu site no Netlify** (será obtida no Passo 3) |
| `PORT` | `5000` | Porta do servidor |
| `FLASK_ENV` | `production` | Ambiente de execução |
| `PYTHONPATH` | `/app` | Caminho para módulos Python |

6.  **Aguarde o deploy**. O Railway detectará o `requirements.txt` e o `Procfile` e fará o deploy automaticamente.
7.  **Anote a URL do Backend**: Após o deploy, o Railway fornecerá uma URL (ex: `https://seu-backend.railway.app`). **Guarde esta URL.**

---

## 🎨 **PASSO 3: Deploy do Frontend (Netlify)**

O frontend é a interface do usuário.

1.  **Acesse** [netlify.com](https://netlify.com) e faça login.
2.  **Crie um novo site** e selecione **"Import an existing project"**.
3.  **Selecione o repositório** que você criou.
4.  **Configure as Build Settings**:
    - **Base directory**: `bingo-game-new`
    - **Build command**: `pnpm install && pnpm run build`
    - **Publish directory**: `bingo-game-new/dist`
5.  **Aguarde o deploy**. O Netlify fará o build e fornecerá a URL do seu site (ex: `https://seu-site.netlify.app`).
6.  **Atualize o Backend**: Volte ao Railway (Passo 2) e use esta URL do Netlify para a variável `FRONTEND_URL`.

---

## 🔗 **PASSO 4: Conectar Frontend ao Backend**

O frontend precisa saber onde o backend está rodando.

1.  **No seu código local**, abra o arquivo `bingo-game-new/src/App.jsx`.
2.  **Procure a linha** que define a `serverUrl` (aproximadamente linha 327).
3.  **Substitua** a URL de exemplo pela URL real do seu Backend no Railway (obtida no Passo 2):

```javascript
// Exemplo de como deve ficar no App.jsx
const serverUrl = window.location.hostname === 'localhost' 
  ? 'http://localhost:5000' 
  : 'https://seu-backend.railway.app' // <-- SUA URL DO RAILWAY AQUI
```

4.  **Faça o commit** desta pequena mudança no `App.jsx` e **faça o push** para o GitHub.
5.  O Netlify fará o redeploy automático do Frontend com a URL correta.

---

## ✅ **PASSO 5: Teste Final**

1.  Acesse a URL do seu site no Netlify.
2.  Verifique se o jogo carrega e se a conexão em tempo real funciona.
3.  Teste a autenticação de admin com a `ADMIN_PASSWORD` que você configurou no Railway.

---

## 📞 **Suporte**

Se tiver qualquer dúvida durante o processo de deploy, me avise!

**O projeto final está pronto para ser compactado e entregue.**

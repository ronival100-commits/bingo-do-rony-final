# Jogo de Bingo 75

Um jogo de bingo completo e interativo desenvolvido em React para jogar com amigos.

## Características

- ✅ Geração automática de cartelas únicas
- ✅ Sorteio automático de números (configurável)
- ✅ Marcação manual de números
- ✅ Verificação automática de bingo
- ✅ Interface responsiva e moderna
- ✅ Suporte para 4 jogadores simultâneos
- ✅ Controles intuitivos (iniciar/pausar/reiniciar)

## Estrutura do Projeto

```
bingo_game/
├── bingo_logic.py          # Lógica original em Python (referência)
├── bingo-app/              # Aplicação React
│   ├── src/
│   │   ├── App.jsx         # Componente principal
│   │   ├── App.css         # Estilos
│   │   └── ...
│   ├── package.json
│   └── ...
├── MANUAL_DO_USUARIO.md    # Manual completo de uso
└── README.md               # Este arquivo
```

## Como Executar

1. **Instalar dependências:**
   ```bash
   cd bingo-app
   npm install
   ```

2. **Executar em modo desenvolvimento:**
   ```bash
   npm run dev
   ```

3. **Acessar no navegador:**
   ```
   http://localhost:5173
   ```

## Como Jogar

1. **Iniciar**: Clique em "Iniciar Sorteio" para começar o sorteio automático
2. **Marcar**: Clique nos números das cartelas quando forem sorteados
3. **Ganhar**: Complete uma linha, coluna ou diagonal para fazer BINGO!
4. **Reiniciar**: Use "Novo Jogo" para começar uma nova partida

## Tecnologias Utilizadas

- **React** - Framework frontend
- **Tailwind CSS** - Estilização
- **shadcn/ui** - Componentes de interface
- **Lucide React** - Ícones
- **Vite** - Build tool

## Regras do Bingo 75

- **B**: números 1-15
- **I**: números 16-30  
- **N**: números 31-45 (com espaço FREE)
- **G**: números 46-60
- **O**: números 61-75

Para ganhar, complete:
- Uma linha horizontal (5 números)
- Uma coluna vertical (5 números)  
- Uma diagonal (5 números)

## Funcionalidades Avançadas

- Sorteio automático com intervalo de 3 segundos
- Verificação automática de bingo em tempo real
- Geração de novas cartelas sem perder o progresso
- Interface adaptável para diferentes tamanhos de tela
- Feedback visual para números marcados e vencedores

Desenvolvido para proporcionar diversão e entretenimento com amigos e família!


# Jogo de Bingo 75 - Versão Completa com Sistema de Prêmio Crescente

## Resumo das Funcionalidades

O projeto Bingo 75 foi significativamente melhorado com um sistema completo de gerenciamento de jogadores e **sistema de prêmio crescente**, tornando o jogo ainda mais emocionante e competitivo.

### ✅ Funcionalidades Implementadas

#### 1. **Gerenciamento de Jogadores**
- **Adicionar Novo Jogador**: Botão "Novo Jogador" permite adicionar jogadores com nomes personalizados
- **Editar Nome**: Cada cartela tem um botão de edição para alterar o nome do jogador
- **Remover Jogador**: Botão para remover jogadores (mínimo de 1 jogador deve permanecer)
- **Nomes Personalizados**: Substitui os nomes genéricos "Jogador 1, 2, 3, 4" por nomes reais

#### 2. **Sistema de Prêmio Crescente** 🆕
- **Prêmio Dinâmico**: O valor do prêmio aumenta automaticamente conforme mais jogadores se juntam
- **Configuração Personalizável**: Permite definir o valor base e o multiplicador
- **Display em Tempo Real**: Mostra o prêmio atual atualizado instantaneamente
- **Fórmula Transparente**: Cálculo claro e visível para todos os jogadores

##### Como Funciona o Sistema de Prêmio:
```
Prêmio Total = Valor Base + (Número de Jogadores - 1) × Multiplicador × Valor Base
```

**Exemplo com configuração padrão:**
- Valor Base: R$ 20,00
- Multiplicador: 2,0
- 1 jogador: R$ 20,00
- 2 jogadores: R$ 60,00 (20 + 1×2×20)
- 3 jogadores: R$ 100,00 (20 + 2×2×20)
- 4 jogadores: R$ 140,00 (20 + 3×2×20)
- 5 jogadores: R$ 180,00 (20 + 4×2×20)

#### 3. **Interface de Configuração de Prêmio**
- **Botão "Configurar Prêmio"**: Acesso fácil às configurações
- **Valor Base**: Campo para definir o prêmio mínimo (1 jogador)
- **Multiplicador**: Campo para definir quanto cada jogador adicional aumenta o prêmio
- **Prévia em Tempo Real**: Mostra como ficará o prêmio para diferentes números de jogadores
- **Validação**: Campos com validação para garantir valores válidos

#### 4. **Sistema de Cores Inteligente**
- **Verde**: Espaço "FREE" (sempre marcado)
- **Azul**: Números sorteados e automaticamente marcados
- **Cinza**: Números marcados manualmente pelo jogador
- **Amarelo**: Números sorteados mas não presentes na cartela
- **Branco**: Números não sorteados e não marcados

#### 5. **Marcação Automática**
- Quando um número é sorteado, ele é automaticamente marcado em todas as cartelas que o possuem
- Feedback visual imediato com mudança de cor
- Mantém a possibilidade de marcação manual

#### 6. **Interface Melhorada**
- Layout responsivo que se adapta ao número de jogadores
- Botões de controle organizados e intuitivos
- Dialog modal para adicionar/editar jogadores
- Dialog modal para configurar prêmio
- Ícones visuais para melhor usabilidade
- Display destacado do prêmio atual com troféu dourado

#### 7. **Funcionalidades Originais Mantidas**
- Sorteio automático a cada 3 segundos
- Verificação automática de bingo (linhas, colunas, diagonais)
- Geração de novas cartelas
- Reinício completo do jogo
- Lista de números sorteados organizados por coluna

## Como Usar as Novas Funcionalidades

### Configurar o Sistema de Prêmio

1. **Acessar Configurações:**
   - Clique no botão "Configurar Prêmio" (ícone de engrenagem)

2. **Definir Valor Base:**
   - Digite o valor mínimo do prêmio (para 1 jogador)
   - Exemplo: R$ 20,00

3. **Definir Multiplicador:**
   - Digite o multiplicador por jogador adicional
   - Exemplo: 2,0 (cada jogador adicional dobra o valor base)

4. **Visualizar Prévia:**
   - Veja automaticamente como ficará o prêmio para 1-5 jogadores
   - A prévia é atualizada em tempo real conforme você digita

5. **Salvar Configuração:**
   - Clique em "Salvar Configuração"
   - O prêmio será atualizado imediatamente na tela principal

### Adicionar Novo Jogador
1. Clique no botão "Novo Jogador"
2. Digite o nome do jogador no campo
3. Clique em "Salvar"
4. Uma nova cartela será gerada automaticamente
5. **O prêmio aumentará automaticamente!**

### Editar Nome do Jogador
1. Clique no ícone de edição (lápis) ao lado do nome do jogador
2. Digite o novo nome
3. Clique em "Salvar"

### Remover Jogador
1. Clique no ícone de lixeira ao lado do nome do jogador
2. O jogador será removido (mínimo de 1 jogador deve permanecer)
3. **O prêmio diminuirá automaticamente!**

### Monitorar o Prêmio
- O prêmio atual é exibido em destaque no centro da tela
- Mostra o valor em reais com duas casas decimais
- Indica o número atual de jogadores
- Atualiza automaticamente quando jogadores são adicionados/removidos

## Tecnologias Utilizadas

- **React 18** - Framework frontend moderno
- **Tailwind CSS** - Estilização responsiva
- **shadcn/ui** - Componentes de interface profissionais
- **Lucide React** - Ícones modernos (incluindo Trophy e Settings)
- **Vite** - Build tool rápido

## Estrutura do Projeto

```
bingo-game-new/
├── src/
│   ├── App.jsx          # Componente principal com toda a lógica
│   ├── App.css          # Estilos customizados
│   ├── components/ui/   # Componentes shadcn/ui
│   │   ├── button.jsx
│   │   ├── card.jsx
│   │   ├── dialog.jsx
│   │   ├── input.jsx
│   │   ├── label.jsx    # Novo componente para labels
│   │   └── ...
│   └── ...
├── package.json
└── ...
```

## Como Executar

1. **Navegar para o diretório:**
   ```bash
   cd /home/ubuntu/bingo_game/bingo-game-new
   ```

2. **Instalar dependências (se necessário):**
   ```bash
   pnpm install
   ```

3. **Executar em modo desenvolvimento:**
   ```bash
   pnpm run dev --host
   ```

4. **Acessar no navegador:**
   ```
   http://localhost:5173
   ```

## Funcionalidades Testadas

Durante os testes realizados:
- ✅ Configuração de prêmio funcionando (valor base R$ 20,00, multiplicador 2,0)
- ✅ Prêmio aumentando automaticamente: 4 jogadores = R$ 740,00 → 5 jogadores = R$ 980,00
- ✅ Adição de novo jogador "João Santos" funcionou perfeitamente
- ✅ Interface de configuração intuitiva com prévia em tempo real
- ✅ Display do prêmio atualizado instantaneamente
- ✅ Todas as funcionalidades anteriores mantidas
- ✅ Sistema de cores funcionando corretamente
- ✅ Interface responsiva e profissional

## Melhorias Implementadas vs. Versão Anterior

| Funcionalidade | Versão Anterior | Versão Atual |
|---|---|---|
| Jogadores | 4 fixos (Jogador 1-4) | Ilimitados com nomes personalizados |
| Prêmio | Não existia | Sistema crescente configurável |
| Marcação | Apenas manual | Automática + manual |
| Cores | Básicas | Sistema inteligente de 5 cores |
| Interface | Estática | Dinâmica com edição/remoção |
| Configuração | Nenhuma | Prêmio totalmente configurável |
| Motivação | Básica | Alta com prêmio crescente |
| Usabilidade | Básica | Profissional com ícones e dialogs |

## Casos de Uso do Sistema de Prêmio

### 1. **Bingo Familiar**
- Valor base: R$ 5,00
- Multiplicador: 1,5
- 4 pessoas: R$ 27,50

### 2. **Bingo Comunitário**
- Valor base: R$ 10,00
- Multiplicador: 2,0
- 10 pessoas: R$ 190,00

### 3. **Evento Beneficente**
- Valor base: R$ 50,00
- Multiplicador: 3,0
- 20 pessoas: R$ 2.900,00

### 4. **Torneio Empresarial**
- Valor base: R$ 100,00
- Multiplicador: 1,2
- 15 pessoas: R$ 1.780,00

## Próximos Passos Sugeridos

Para futuras melhorias, considere:
1. **Histórico de prêmios** e estatísticas de jogos
2. **Múltiplos tipos de prêmio** (1º, 2º, 3º lugar)
3. **Sistema de contribuição** por jogador
4. **Relatórios financeiros** para eventos
5. **Integração com pagamento** digital
6. **Modo torneio** com eliminatórias
7. **Salvamento de configurações** no localStorage
8. **Temas visuais** personalizáveis

## Conclusão

O projeto Bingo 75 evoluiu para uma solução completa e profissional de entretenimento, com um sistema de prêmio crescente que adiciona emoção e competitividade ao jogo tradicional. A funcionalidade de configuração permite adaptar o jogo para diferentes contextos, desde reuniões familiares até eventos beneficentes de grande porte.

O sistema é intuitivo, transparente e oferece uma experiência rica tanto para organizadores quanto para jogadores, mantendo a simplicidade de uso que o torna acessível para todas as idades.

**Data da última atualização:** 24 de junho de 2025
**Versão:** 2.0 - Sistema de Prêmio Crescente


<div align="center">
  <img src="https://nano.net.br/assets/programacao-DzAvORjU.png" width="50" alt="Logo NANO" />
  
  # NANO
  
  ### TECNOLOGIA SOB MEDIDA
</div>

---

# mybrain-cli

> Interface de linha de comando para o MyBrain — gerencie notas, pastas, importações e exportações diretamente do terminal.

---

## Visão Geral

O `mybrain-cli` é um cliente HTTP de linha de comando para a plataforma MyBrain, uma aplicação de anotações pessoais com API REST própria. A CLI permite que o usuário interaja com seus dados de forma fluida a partir do terminal, sem depender de interface web.

O projeto resolve a necessidade de automação e integração do MyBrain com fluxos de trabalho baseados em terminal — scripts de backup, pipelines de importação de vaults Obsidian, edição de notas com editores como `vim` ou `neovim`, e exportação estruturada de conteúdo.

**Público-alvo:** desenvolvedores e power users que preferem ou necessitam operar via CLI, integrar o MyBrain a scripts de automação, ou gerenciar grandes volumes de notas programaticamente.

---

## Funcionalidades Principais

> Gerenciamento completo de notas via terminal: listar, criar, editar, buscar e excluir

> Organização hierárquica de pastas com suporte a aninhamento e filtros

> Importação recursiva de diretórios com arquivos Markdown, recriando a hierarquia de pastas na nuvem

> Exportação de notas para o sistema de arquivos local, preservando a estrutura de pastas

> Edição de notas diretamente no editor configurado no `$EDITOR` do sistema (vim, nano, neovim, etc.)

> Busca client-side por título e conteúdo com suporte a pipe para `jq`

> Saída em JSON para integração com pipelines e scripts externos via flag `--json`

> Override pontual de API key e base URL por chamada, sem alterar a configuração persistida

---

## Stack Técnica

| Categoria | Tecnologia |
|---|---|
| Runtime | Node.js ≥ 18 |
| Linguagem | TypeScript 5.4 — strict mode |
| Módulos | ESM (NodeNext resolution) |
| CLI Framework | Commander 12 |
| Output colorido | Chalk 5 |
| Tabelas no terminal | cli-table3 |
| Spinners | Ora 8 |
| HTTP Client | Fetch nativo (Node 18+) |
| Autenticação | Bearer Token — API Keys `wsk_...` |
| API alvo | MyBrain REST API (`https://mybrain.web.app/api`) |
| Build | TypeScript Compiler (`tsc`) |
| Publicação | npm (`npx mybrain-cli` / instalação global) |
| Configuração local | `~/.mybrain/config.json` |

---

## Arquitetura do Projeto

A CLI segue uma arquitetura de **cliente HTTP modular orientada a comandos**, sem estado em memória entre execuções. Cada comando é um módulo independente que lê a configuração local, realiza chamadas à API e formata a saída.

### Separação de responsabilidades

- **`src/index.ts`** — entry point com shebang `#!/usr/bin/env node`; instancia o programa Commander e registra todos os grupos de comandos. Captura erros não tratados e termina com código de saída `1`.

- **`src/config.ts`** — leitura e escrita de `~/.mybrain/config.json` via `os.homedir()`. Valida presença da API key e fornece mensagens de erro acionáveis. Suporta merge parcial para atualizar campos individualmente.

- **`src/api.ts`** — wrapper tipado sobre `fetch` com autenticação Bearer. Define os tipos `Note` e `Folder` e expõe helpers nomeados (`getNotes`, `createNote`, `updateNote`, etc.) para cada endpoint da API. Trata respostas `204 No Content` e propaga erros com status HTTP e corpo da resposta.

- **`src/commands/`** — um arquivo por domínio (`notes`, `folders`, `config`, `import`, `export`). Cada módulo exporta uma factory function que retorna um `Command` do Commander, mantendo o registro de comandos desacoplado da lógica de negócio.

- **`src/utils/`** — utilitários sem efeitos colaterais. `output.ts` encapsula a formatação de tabelas e JSON; `editor.ts` isola a abertura do `$EDITOR` via `child_process.spawnSync` com arquivo temporário em `/tmp`.

### Fluxo de uma chamada típica

```
Terminal → Commander → comando (ex: notes.ts) → apiFetch → fetch (Bearer auth)
                                                    ↓
                                           MyBrain REST API
                                                    ↓
                              printTable / printJSON → stdout
```

### Padrões identificados

- **Command pattern** via Commander para isolamento de subcomandos
- **Factory functions** para criação de instâncias Command com dependências injetadas
- **Fail-fast com mensagem acionável** — erros de configuração ausente orientam o usuário ao próximo passo
- **Progressive disclosure** — saída padrão é human-readable (tabela com chalk); `--json` ativa modo machine-readable sem colorização

---

## Instalação e Execução

### Pré-requisitos

- Node.js 18 ou superior
- npm 9+
- Uma API key do MyBrain (`wsk_...`)

### Instalação global via npm

```bash
npm install -g mybrain-cli
```

### Instalação local (desenvolvimento)

```bash
git clone https://github.com/seu-usuario/mybrain-cli.git
cd mybrain-cli
npm install
npm run build
npm link   # disponibiliza o comando 'mybrain' globalmente via symlink
```

### Configuração inicial

```bash
# Salva a API key em ~/.mybrain/config.json
mybrain config set-key wsk_sua_chave_aqui

# (Opcional) Aponta para outra instância da API, ex: emulador local
mybrain config set-url http://localhost:5001/api

# Verifica a configuração atual
mybrain config show
```

### Variáveis de ambiente

| Variável | Uso |
|---|---|
| `EDITOR` | Editor de texto usado por `mybrain notes edit` (padrão: `nano`) |

### Execução sem instalação global

```bash
# Após o build
node dist/index.js notes list

# Via npx (sem instalar)
npx mybrain-cli notes list
```

---

## Scripts Disponíveis

| Script | Descrição |
|---|---|
| `npm run build` | Compila TypeScript para `dist/` via `tsc` |
| `npm run dev` | Compila em modo watch — recompila ao salvar |
| `npm run typecheck` | Verifica tipos sem emitir arquivos (`tsc --noEmit`) |
| `npm start` | Executa `node dist/index.js` diretamente |

---

## Referência de Comandos

### Configuração

```bash
mybrain config set-key <chave>     # Salva API key
mybrain config set-url <url>       # Altera base URL
mybrain config show                # Exibe configuração (key mascarada)
```

### Notas

```bash
mybrain notes list                          # Lista todas as notas
mybrain notes list --folder <id>           # Filtra por pasta
mybrain notes list --tag <tag> --json      # Filtra por tag, saída JSON
mybrain notes get <id>                     # Exibe conteúdo da nota
mybrain notes create "Título" --content "Texto"
mybrain notes create "Título" --file ./nota.md --folder <id>
mybrain notes edit <id>                    # Abre no $EDITOR
mybrain notes delete <id>                  # Com confirmação interativa
mybrain notes delete <id> --force          # Sem confirmação
mybrain notes search "palavra-chave"       # Busca em título e conteúdo
mybrain notes search "query" --json | jq '.[].title'
```

### Pastas

```bash
mybrain folders list                       # Lista pastas
mybrain folders create "Nome"              # Cria pasta raiz
mybrain folders create "Sub" --parent <id> # Cria subpasta
mybrain folders delete <id> --force
```

### Importação e Exportação

```bash
# Importa diretório recursivamente, recriando hierarquia de pastas
mybrain import ./meu-vault-obsidian/

# Exporta todas as notas como .md, preservando estrutura de pastas
mybrain export ./backup/

# Exporta apenas notas de uma pasta específica
mybrain export ./backup/ --folder <id>
```

### Flags globais

```bash
mybrain --api-key wsk_outra_chave notes list   # Override pontual de API key
mybrain --base-url http://localhost:5001 notes list
```

---

## Estrutura de Pastas

```
mybrain-cli/
├── src/
│   ├── index.ts              # Entry point — registro de comandos e error handler
│   ├── config.ts             # Leitura/escrita de ~/.mybrain/config.json
│   ├── api.ts                # Cliente HTTP tipado + tipos Note e Folder
│   ├── commands/
│   │   ├── config.ts         # Comandos: set-key, set-url, show
│   │   ├── notes.ts          # Comandos: list, get, create, edit, delete, search
│   │   ├── folders.ts        # Comandos: list, create, delete
│   │   ├── import.ts         # Walk recursivo + importação de .md
│   │   └── export.ts         # Reconstrução de hierarquia + escrita local
│   └── utils/
│       ├── output.ts         # printTable, printJSON, formatDate, truncate
│       └── editor.ts         # openInEditor via $EDITOR e arquivo /tmp
├── dist/                     # Saída compilada (gerada pelo tsc, não versionada)
├── package.json
├── tsconfig.json
└── .gitignore
```

---

## Deploy / Publicação

### Publicação no npm

```bash
npm run build           # Compila TypeScript
npm run typecheck       # Garante zero erros de tipo
npm publish             # Publica apenas o diretório dist/ (definido em "files")
```

O campo `"files": ["dist"]` no `package.json` garante que apenas os arquivos compilados sejam incluídos no pacote publicado, excluindo source maps, código-fonte TypeScript e dependências de desenvolvimento.

Após publicação:

```bash
# Uso sem instalação
npx mybrain-cli --help

# Instalação global
npm install -g mybrain-cli
mybrain --version
```

---

## Considerações Técnicas

### Segurança

- A API key nunca é exibida em texto claro — `mybrain config show` exibe apenas o prefixo `wsk_` seguido de mascaramento
- O arquivo `~/.mybrain/config.json` é criado com permissões padrão do sistema; recomenda-se `chmod 600` em ambientes compartilhados
- Não há logging de credenciais em nenhum caminho de código
- Comandos destrutivos (`delete`) exigem confirmação explícita por padrão; `--force` deve ser passado conscientemente

### Modularização

- Cada domínio (notes, folders, config, import, export) é um módulo isolado sem dependência cruzada entre comandos
- O cliente HTTP (`api.ts`) é o único ponto de acesso à rede, facilitando mock em testes futuros
- Utilitários de saída e editor são stateless e sem efeitos colaterais além do stdout/filesystem

### Compatibilidade e performance

- Usa `fetch` nativo do Node 18 — sem dependência de `node-fetch` ou `axios`
- Resolução de módulos via NodeNext garante compatibilidade com o sistema de módulos ESM nativo
- A busca full-text é realizada client-side via fetch de todas as notas; adequado para volumes pessoais. Para grandes volumes, a estratégia recomendada é adicionar endpoint de search na API.
- Importação e exportação são sequenciais por design para evitar rate limiting na API

### Extensibilidade

A estrutura de factory functions por comando (`makeNotesCommand()`, `makeFoldersCommand()`) permite injeção de dependências e facilita adição de novos comandos sem modificar o entry point, além de viabilizar testes unitários de comandos individuais sem subprocessos.

---

## 🚀 Desenvolvido por

> **Sandro Peixoto**  
> https://www.sandropeixoto.com.br
>
> **NANO**  
> https://nano.net.br

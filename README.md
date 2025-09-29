# AgendaSegura - Sistema de Agendamento Seguro

Sistema de agendamento com autenticação multifator (MFA) e criptografia de dados sensíveis, desenvolvido como projeto final da disciplina de Segurança de Software.

## 📋 Requisitos do Projeto

### RF01: Autenticação Segura com MFA
- Sistema de login com email e senha
- Autenticação de dois fatores (2FA) usando TOTP
- Geração de QR Code para configuração do MFA
- Sessões seguras com cookies HTTP-only

### RF02: Gestão de Clientes com Criptografia
- Cadastro, edição e visualização de clientes
- Campo de observações criptografado automaticamente
- Soft delete para preservar histórico
- Validação de dados de entrada

### RF03: Sistema de Agendamento
- Criação, edição e exclusão de agendamentos
- Controle de status (agendado, confirmado, concluído, cancelado)
- Prevenção de conflitos de horário
- Relacionamento com clientes

### RF04: Dashboard de Visualização Rápida
- Estatísticas gerais do sistema
- Agendamentos do dia e próximos
- Clientes mais ativos
- Ações rápidas

### RF05: Direito ao Esquecimento
- Exclusão completa de dados do cliente
- Remoção de agendamentos relacionados
- Implementação de soft delete
- Conformidade com LGPD

## 🏗️ Arquitetura e Modelagem

### Stack Tecnológica
- **Backend**: Node.js + Express.js
- **View Engine**: EJS (Embedded JavaScript Templates)
- **Banco de Dados**: SQLite
- **ORM**: Prisma
- **Autenticação**: Express-session + MFA (TOTP)
- **Criptografia**: Crypto nativo do Node.js
- **Segurança**: Helmet.js, bcrypt, express-rate-limit

### Diagrama de Componentes

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Navegador     │    │   Express.js    │    │   Prisma ORM    │
│   do Usuário    │◄──►│   (Rotas,       │◄──►│   (Mapeamento   │
│                 │    │   Controladores,│    │    Objeto-      │
│                 │    │   Views EJS)    │    │    Relacional)  │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │                        │
                                ▼                        ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │   Middleware    │    │   Arquivo de    │
                       │   de Segurança  │    │   Banco SQLite  │
                       │   (Helmet,      │    │   (database.db) │
                       │    Rate Limit)  │    │                 │
                       └─────────────────┘    └─────────────────┘
```

### Diagrama de Sequência - Cadastro de Agendamento

```
Cliente    │    Navegador    │    Express.js    │    Prisma    │    SQLite
    │      │        │        │        │        │      │        │      │
    │─────►│        │        │        │        │      │        │      │
    │      │   POST /schedule/new     │        │      │        │      │
    │      │─────────────────────────►│        │      │        │      │
    │      │        │        │        │        │      │        │      │
    │      │        │        │   Buscar clientes      │        │      │
    │      │        │        │───────────────────────►│        │      │
    │      │        │        │        │        │      │        │      │
    │      │        │        │        │        │   SELECT * FROM clientes
    │      │        │        │        │        │─────────────────────►│
    │      │        │        │        │        │      │        │      │
    │      │        │        │        │        │◄─────│        │◄─────│
    │      │        │        │◄───────│        │      │        │      │
    │      │   Renderizar formulário  │        │      │        │      │
    │      │◄─────────────────────────│        │      │        │      │
    │      │        │        │        │        │      │        │      │
    │─────►│   POST /schedule/new     │        │      │        │      │
    │      │   (dados do agendamento) │        │      │        │      │
    │      │─────────────────────────►│        │      │        │      │
    │      │        │        │        │        │      │        │      │
    │      │        │        │   Validar dados       │        │      │
    │      │        │        │        │        │      │        │      │
    │      │        │        │   Criar agendamento   │        │      │
    │      │        │        │───────────────────────►│        │      │
    │      │        │        │        │        │      │        │      │
    │      │        │        │        │        │   INSERT INTO agendamentos
    │      │        │        │        │        │─────────────────────►│
    │      │        │        │        │        │      │        │      │
    │      │        │        │        │        │◄─────│        │◄─────│
    │      │        │        │◄───────│        │      │        │      │
    │      │   Redirect para lista    │        │      │        │      │
    │      │◄─────────────────────────│        │      │        │      │
```

### Modelo Entidade-Relacionamento (MER)

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│    Usuarios     │    │    Clientes     │    │  Agendamentos   │
│                 │    │                 │    │                 │
│ id (PK)         │    │ id (PK)         │    │ id (PK)         │
│ email (UK)      │    │ nome            │    │ titulo          │
│ senha           │    │ email           │    │ descricao       │
│ nome            │    │ telefone        │    │ dataHora        │
│ mfaSecret       │    │ observacoes     │    │ status          │
│ mfaEnabled      │    │ ativo           │    │ createdAt       │
│ createdAt       │    │ usuarioId (FK)  │    │ updatedAt       │
│ updatedAt       │    │ createdAt       │    │ usuarioId (FK)  │
└─────────────────┘    │ updatedAt       │    │ clienteId (FK)  │
         │              └─────────────────┘    └─────────────────┘
         │                       │                       │
         │                       │                       │
         │              ┌────────▼────────┐              │
         │              │                 │              │
         │              │  1:N            │              │
         │              │                 │              │
         │              └─────────────────┘              │
         │                       │                       │
         │                       │                       │
         │              ┌────────▼────────┐              │
         │              │                 │              │
         │              │  1:N            │              │
         │              │                 │              │
         │              └─────────────────┘              │
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 │
                                 │
                                 │
                    ┌────────────▼────────────┐
                    │                         │
                    │  1:N (Usuarios)         │
                    │                         │
                    └─────────────────────────┘
```

## 🚀 Instalação e Configuração

### Pré-requisitos
- Node.js (versão 16 ou superior)
- npm ou yarn

### Passos para Instalação

1. **Clone o repositório**
```bash
git clone https://github.com/Jpaulo47/N693-Seguranca-projeto-software---projeto-final.git
cd agenda-segura
```

2. **Instale as dependências**
```bash
npm install
```

3. **Configure o banco de dados**
```bash
npx prisma generate
npx prisma db push
```

4. **Configure as variáveis de ambiente**
```bash
# Copie o arquivo de exemplo
cp .env.example .env

# Edite o arquivo .env com suas configurações
```

5. **Execute a aplicação**
```bash
# Modo desenvolvimento
npm run dev

# Modo produção
npm start
```

6. **Acesse a aplicação**
```
http://localhost:3000
```

## 🔧 Scripts Disponíveis

```bash
# Desenvolvimento com auto-reload
npm run dev

# Executar em produção
npm start

# Gerar cliente Prisma
npm run db:generate

# Sincronizar banco de dados
npm run db:push

# Abrir Prisma Studio
npm run db:studio
```

## 🔒 Recursos de Segurança

### Autenticação e Autorização
- Senhas criptografadas com bcrypt (12 rounds)
- Sessões seguras com cookies HTTP-only
- Autenticação de dois fatores (TOTP)
- Rate limiting para prevenir ataques de força bruta

### Proteção de Dados
- Criptografia AES-256-CBC para dados sensíveis
- Validação de entrada com express-validator
- Sanitização de dados para prevenir XSS
- Headers de segurança com Helmet.js

### Prevenção de Vulnerabilidades
- Proteção contra SQL Injection (Prisma ORM)
- Proteção contra XSS (sanitização e CSP)
- Proteção contra CSRF (cookies seguros)
- Proteção contra clickjacking

## 📊 Testes de Segurança

### SCA (Análise de Dependências)
- **Ferramenta**: GitHub Dependabot
- **Configuração**: Ativado automaticamente no repositório
- **Frequência**: Verificação diária
- **Ações**: Atualização automática de dependências vulneráveis

### SAST (Análise Estática)
- **Ferramenta**: SonarLint (extensão VS Code)
- **Configuração**: Análise em tempo real durante desenvolvimento
- **Cobertura**: Código JavaScript/Node.js
- **Relatórios**: Integrados ao IDE

### DAST (Análise Dinâmica)
- **Ferramenta**: OWASP ZAP
- **Configuração**: Scan automatizado
- **Alvo**: http://localhost:3000
- **Frequência**: Execução manual durante testes

## 📁 Estrutura do Projeto

```
agenda-segura/
├── app.js                 # Arquivo principal da aplicação
├── config.js              # Configurações da aplicação
├── package.json           # Dependências e scripts
├── prisma/
│   ├── schema.prisma      # Schema do banco de dados
│   └── client.js          # Cliente Prisma
├── routes/
│   ├── auth.js            # Rotas de autenticação
│   ├── clients.js         # Rotas de clientes
│   ├── schedule.js        # Rotas de agendamentos
│   └── dashboard.js       # Rotas do dashboard
├── views/
│   ├── layout.ejs         # Layout principal
│   ├── error.ejs          # Página de erro
│   ├── auth/              # Views de autenticação
│   ├── clients/           # Views de clientes
│   ├── schedule/          # Views de agendamentos
│   └── dashboard/         # Views do dashboard
└── public/                # Arquivos estáticos
```

## 🤝 Contribuição

1. Fork o projeto
2. Crie uma branch para sua feature (`git checkout -b feature/AmazingFeature`)
3. Commit suas mudanças (`git commit -m 'Add some AmazingFeature'`)
4. Push para a branch (`git push origin feature/AmazingFeature`)
5. Abra um Pull Request

## 📝 Licença

Este projeto está sob a licença MIT. Veja o arquivo [LICENSE](LICENSE) para mais detalhes.

## 👨‍💻 Autor

- Projeto desenvolvido para a disciplina N693 - Segurança de Software



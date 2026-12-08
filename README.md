# 🔥 DealForge

> Transformando promoções em oportunidades.

---

## 📖 Sobre o Projeto

O **DealForge** é uma plataforma web desenvolvida para centralizar, comparar e facilitar a aquisição de jogos digitais em promoção através de múltiplas distribuidoras e marketplaces.

Inspirado na temática de uma **forja**, o sistema "forja" as melhores oportunidades para os usuários, reunindo preços, informações técnicas e benefícios exclusivos em uma única plataforma.

Além da comparação de preços, o DealForge oferece funcionalidades de compra integrada, gerenciamento de usuários, sistema de cupons, lista de desejos, carrinho de compras e diferentes níveis de autorização para parceiros e administradores.

---

## 🚀 Conheça os Devs e Orientadores! 🤝

- [![EnzoNicoletti](https://img.shields.io/badge/EnzoNicoletti-00ff59?style=for-the-badge&logo=github)](https://github.com/EnzoNicoletti)

- [![@MichelAcre](https://img.shields.io/badge/MichelAcre-ff7600?style=for-the-badge&logo=github)](https://github.com/MichelAcre)

- [![@PedrUrchella13](https://img.shields.io/badge/PedrUrchella13-6300ec?style=for-the-badge&logo=github)](https://github.com/PedrUrchella13)

- [![@biel-365](https://img.shields.io/badge/biel365-0c23a3?style=for-the-badge&logo=github)](https://github.com/biel-365)

**Orientadores:**

- [@ProfCastello](https://github.com/ProfCastello)
- [@ProfCristianoDePaula](https://www.github.com/ProfCristianoDePaula)

---

## 🚀 Tecnologias Utilizadas

### Frontend

* React
* Vite
* JavaScript
* Chakra UI
* Material UI
* Bootstrap
* Bootstrap Icons

### Backend

* C#

### Banco de Dados e Autenticação

* Supabase

---

## 🎮 Acesse o Projeto no Link Abaixo!

[DealForge](https://github.com/MichelAcre/dealforge-react/tree/main)

---

## 🧠 Aqui, você pode ver exatamante as branches do GitHub que cada Membro fez!

- [Branches de EnzoNicoletti](https://github.com/MichelAcre/dealforge-react/tree/Enzo)

- [Branches de MichelAcre](https://github.com/MichelAcre/dealforge-react/tree/Michel)

- [Branches de PedrUrchella13](https://github.com/MichelAcre/dealforge-react/tree/Pedro)

- [Branches de biel-365](https://github.com/MichelAcre/dealforge-react/tree/Biel)

---

**🖌️ Sinta-se livre para analisar nossa estrutura! ⇨**
[Figma](https://www.figma.com/design/DXvxjg4T98sESl2VOVV3xb/DealForge?node-id=120-3&p=f&t=6pm5Y7DjdykN8waR-0)

---
**💪 Você pode ver todo o processo desafiador que nossa equipe passou para desenvolver as funcionalidades do site aqui** ⇨ [Clickup](https://app.clickup.com/9013984720/v/l/6-901326373316-1)

---

**📄 Fique a vontade para ver o nosso Levantamento de Requisitos, foi muito importante para montar este projeto!** ⇨ [Levantamento De Requisitos.pdf](https://github.com/user-attachments/files/28840831/Modelo_Levantamento_Requisitos_I1DS_2026.pdf.pdf)


## 🎨 Identidade Visual

O DealForge possui uma identidade inspirada em uma forja moderna, combinando elementos tecnológicos e visuais contemporâneos.

### Tema Claro

* Branco
* Laranja

### Tema Escuro

* Cinza
* Vinho

### Estilo Visual

* Glassmorphism (efeito de vidro)
* Interface moderna e responsiva
* Componentização baseada em Design System

---

# 🏗 Arquitetura Geral

```text
Frontend (React + Vite)
        │
        ▼
     Supabase
(Banco + Auth + Storage)
        │
        ▼
 Backend C#
(Regras de Negócio)
```

---

# 🔐 Sistema de Autenticação

O DealForge utiliza autenticação segura através do Supabase.

### Métodos de Login

* E-mail e senha
* Google
* Facebook
* Apple ID

### Cadastro de Usuários

Novos usuários podem criar contas através dos provedores disponíveis ou utilizando credenciais próprias.

---

# 👤 Níveis de Autorização

O sistema possui três níveis hierárquicos de acesso.

## User (Baixo)

Usuário comum da plataforma.

### Permissões

* Pesquisar jogos
* Comparar preços
* Visualizar informações técnicas
* Adicionar itens ao carrinho
* Gerenciar lista de desejos
* Resgatar cupons
* Editar perfil

---

## Partner (Médio)

Parceiros comerciais da plataforma.

### Permissões

Todas as permissões do usuário comum, além de:

* Dashboard de vendas
* Dashboard de usuários ativos
* Dashboard de compras
* Criação de cupons promocionais
* Acompanhamento de desempenho comercial

---

## Admin (Alto)

Maior nível de autorização do sistema.

### Permissões

* Controle total da plataforma
* Gerenciamento completo de usuários
* Gerenciamento de parceiros
* Gerenciamento de cupons
* Acesso administrativo ao banco de dados
* Configurações globais do sistema
* Monitoramento operacional

---

# 🎮 Funcionalidades

## Comparação de Preços

* Consulta de preços em múltiplas plataformas.
* Exibição das melhores ofertas disponíveis.

## Busca Inteligente

* Pesquisa rápida de jogos.
* Filtragem de resultados.

## Informações Técnicas

* Dados detalhados dos jogos.
* Especificações e características relevantes.

## Carrinho de Compras

* Adição e remoção de produtos.
* Gerenciamento de compras.

## Lista de Desejos

* Salvamento de jogos favoritos.
* Acompanhamento de promoções futuras.

## Sistema de Cupons

* Resgate de cupons promocionais.
* Aplicação de descontos.

## Perfil do Usuário

* Gerenciamento de informações pessoais.
* Histórico de atividades.

---

# 📂 Estrutura Inicial do Projeto

```text
DealForge/
│
├── dealforge-react/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   └── assets/
│
│
└── docs/
```

---

# ⚙️ Instalação

## Clonar o Repositório

```bash
git clone <url-do-repositorio>
```

## Entrar na Pasta

```bash
cd dealforge
```

## Instalar Dependências

```bash
npm install
```

## Executar o Projeto

```bash
npm run dev
```

---

# 🔧 Variáveis de Ambiente

### Front-end

Crie `dealforge-vite/client/.env` com os valores públicos necessários para o Supabase e o servidor Socket.IO. Use `dealforge-vite/client/.env.example` como referência. A chave `anon`/publishable é destinada ao cliente e deve ser protegida por políticas RLS; nunca coloque chaves `service_role` ou secret no front-end.

### API .NET e PostgreSQL

Para desenvolvimento local, configure a connection string via User Secrets, a partir da raiz do repositório:

```powershell
dotnet user-secrets set "ConnectionStrings:DefaultConnection" "<CONNECTION_STRING>" --project dealforge-api
```

O `UserSecretsId` já está configurado no projeto. Não salve a connection string em `appsettings.json` ou em arquivos versionados.

Em ambientes de implantação, defina a variável de ambiente `ConnectionStrings__DefaultConnection` no gerenciador de segredos/plataforma de hospedagem. A API encerra a inicialização com uma mensagem clara se `DefaultConnection` não estiver configurada; o conteúdo da conexão não é incluído na mensagem.

> **Atenção:** a API .NET ainda não está integrada ao frontend e não possui autenticação/autorização. Ela não deve ser publicada publicamente nesta etapa. Consulte [`dealforge-api/SECURITY.md`](dealforge-api/SECURITY.md) antes de expô-la.

### Servidor Socket.IO

Configure localmente as variáveis indicadas em `dealforge-vite/server/.env.example`. Mantenha a chave `SUPABASE_SERVICE_ROLE_KEY` somente no servidor e forneça seu valor por um mecanismo local ou de segredos de implantação, nunca no front-end ou no repositório. A variável `CORS_ORIGIN` deve conter as origens HTTP autorizadas, separadas por vírgula.

### API administrativa de usuários

O servidor Node expõe endpoints administrativos para o painel `/admin/users`:

* `GET /api/admin/users?page=&perPage=&search=&role=` lista contas do Supabase Auth, combina os dados de `profiles` e aceita busca por nome, sobrenome, e-mail ou UUID.
* `PATCH /api/admin/users/:id` atualiza nome, sobrenome, papel e e-mail.
* `DELETE /api/admin/users/:id` exclui a conta do Supabase Auth.

Todos exigem `Authorization: Bearer <access_token>` de uma sessão Supabase cujo `profiles.role` seja `admin`. A autorização é validada no servidor; esconder itens na interface não concede nem substitui permissão. O frontend acessa o servidor pela variável `VITE_API_URL` ou, na ausência dela, por `VITE_SOCKET_URL`.

A atualização entre `auth.users` e `profiles` não é atômica. Quando o perfil é salvo e o e-mail falha, a API responde com `partial: true` para que a interface recarregue os dados. A mudança de e-mail depende da configuração de confirmação do projeto Supabase e pode ficar pendente. A exclusão usa `supabase.auth.admin.deleteUser`; dependências e triggers do banco podem impedir a remoção ou deixar um perfil remanescente, situações informadas pela API.

A busca e o filtro por papel percorrem as páginas do Supabase Auth no servidor, com limite de 20.000 contas por consulta; acima disso a API responde com erro controlado. Como a fonte da listagem é o Auth, perfis sem conta de autenticação não aparecem na tela.

Testes automatizados do servidor: em `dealforge-vite/server`, execute `npm test`. Os testes usam um Supabase simulado e não alteram contas reais.

---

# 📈 Objetivos do Projeto

O DealForge busca:

* Centralizar ofertas de jogos digitais.
* Facilitar a tomada de decisão dos consumidores.
* Criar um ecossistema de parceiros comerciais.
* Oferecer uma experiência moderna e intuitiva.
* Tornar-se uma referência em comparação de preços para jogos digitais.

---

# 🏛 Arquitetura Detalhada do Sistema

O DealForge foi desenvolvido seguindo uma arquitetura baseada na separação de responsabilidades entre interface, autenticação, banco de dados e regras de negócio.

O objetivo dessa divisão é garantir maior organização do código, facilidade de manutenção e escalabilidade futura.

Usuário
   │
   ▼
Frontend React
   │
   ▼
Context API
(AuthContext, WishlistContext, etc.)
   │
   ▼
Services (api.js)
   │
   ▼
Supabase Client
   │
   ├────────► Authentication
   │
   ├────────► Database
   │
   └────────► Storage

# 🗄 Estrutura do Banco de Dados

O banco de dados foi modelado para representar os principais elementos da plataforma de comércio e comparação de jogos digitais. Aqui estão as tabelas principais:

## Tabela de Usuários
profiles

Responsável por armazenar informações complementares dos usuários autenticados.

```
profiles
│
├── id
├── first_name
├── last_name
├── profile_image_url
├── role
├── created_at
└── updated_at

profiles.id
      │
      ▼
auth.users.id
```
---

## Tabela de Jogos

A tabela de jogos concentra todas as informações exibidas na plataforma.

```
games
│
├── id
├── title
├── description
├── price
├── discount
├── image_url
├── release_date
└── publisher
```
---

## 🔐 Autenticação e Segurança

O sistema utiliza o Supabase Authentication para gerenciamento de acesso, além do armazenamento de usuários em uma tabela para a autorização de 3 níveis.

```
Usuário
   │
   ▼
Tela de Login
   │
   ▼
Supabase Auth
   │
   ▼
Validação
   │
   ▼
Criação da Sessão
   │
   ▼
Redirecionamento
```
Após a autenticação:

O token da sessão é armazenado pelo Supabase.
O React recupera os dados da sessão.
O perfil do usuário é carregado.
O sistema identifica o nível de permissão através do campo role.

---

# 📊 Funcionalidades Implementadas

Além das funcionalidades visíveis ao usuário, o projeto também contempla:

Sistema de Sessão
Persistência automática de login.
Recuperação de sessão após atualização da página.
Logout seguro.
Integração Banco ↔ Frontend
Dados carregados diretamente do Supabase.
Atualizações refletidas em tempo real.
Estrutura preparada para expansão futura.
Sistema de Perfis
Cadastro de usuários.
Atualização de informações pessoais.
Controle de permissões por cargo.
Estrutura Escalável

O projeto foi desenvolvido utilizando padrões modernos de componentização e separação de responsabilidades, permitindo a inclusão de novas funcionalidades sem necessidade de reestruturação significativa do código existente.

---

# 🎯 Decisões Técnicas do Projeto

Durante o desenvolvimento do DealForge foram adotadas tecnologias modernas visando desempenho, escalabilidade e facilidade de manutenção.

React

Escolhido pela componentização, reutilização de código e ampla adoção no mercado.

Vite

Utilizado para proporcionar compilação rápida e melhor experiência de desenvolvimento.

Supabase

Selecionado por oferecer autenticação, banco de dados PostgreSQL e armazenamento de arquivos em uma única plataforma.

Context API

Utilizada para compartilhamento global de estados, especialmente autenticação e informações do usuário.

Componentização

A aplicação foi construída utilizando componentes reutilizáveis para reduzir duplicação de código e facilitar futuras expansões.

Controle por Papéis (RBAC)

A utilização de níveis de acesso permite que usuários, parceiros e administradores possuam experiências e permissões específicas dentro da plataforma.

---

# 📄 Licença

Este projeto está sob desenvolvimento da equipe DealForge.

Todos os direitos reservados © DealForge.

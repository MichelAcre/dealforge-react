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
├── frontend/
│   ├── src/
│   ├── components/
│   ├── pages/
│   ├── services/
│   ├── hooks/
│   └── assets/
│
├── backend/
│   ├── Controllers/
│   ├── Services/
│   ├── Models/
│   ├── Repositories/
│   └── DTOs/
│
├── database/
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

Exemplo:

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

---

# 📈 Objetivos do Projeto

O DealForge busca:

* Centralizar ofertas de jogos digitais.
* Facilitar a tomada de decisão dos consumidores.
* Criar um ecossistema de parceiros comerciais.
* Oferecer uma experiência moderna e intuitiva.
* Tornar-se uma referência em comparação de preços para jogos digitais.

---

# 📄 Licença

Este projeto está sob desenvolvimento da equipe DealForge.

Todos os direitos reservados © DealForge.

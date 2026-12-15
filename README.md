# FitChallenge 🏋️

Descrição do projeto

O FitChallenge é um aplicativo mobile desenvolvido com o objetivo de auxiliar os usuários na organização e no acompanhamento de seus treinos físicos.

A aplicação oferece uma interface simples e intuitiva, permitindo cadastrar exercícios, visualizar atividades, acompanhar o progresso dos treinos e consultar uma biblioteca de exercícios físicos.

O projeto foi desenvolvido com integração entre frontend mobile, backend, banco de dados, API externa e recursos nativos do dispositivo móvel.

 Tecnologias utilizadas

Frontend:
- JavaScript
- React Native
- Expo

Backend:
- Node.js
- Express

Banco de dados:
- SQLite

API externa:
- wger API

Recursos nativos:
- Câmera
- Geolocalização (GPS)
- Notificações

 Funcionalidades

- Tela inicial com estatísticas dos treinos.
- Cadastro de exercícios físicos.
- Listagem e gerenciamento de exercícios.
- Atualização e exclusão de registros.
- Pesquisa e filtros de exercícios.
- Marcação de exercícios como concluídos.
- Biblioteca de exercícios integrada à API wger.
- Utilização da câmera do dispositivo.
- Obtenção da localização do dispositivo.
- Lembretes de treino por notificações, configurados para as 16h.

Estrutura do projeto

```text
FitChallenge/
├── backend/
│   ├── server.js
│   ├── fittrack.db
│   ├── package.json
│   └── package-lock.json
├── App.js
├── package.json
├── package-lock.json
└── README.md
```

 Requisitos para execução

Para executar o projeto, é necessário ter:

- Node.js instalado.
- npm instalado.
- Visual Studio Code.
- Expo Go instalado no celular.
- Computador e celular conectados à mesma rede Wi-Fi para comunicação com o backend local.

Como executar o projeto

 Clonar o repositório

```bash
git clone https://github.com/nhaygomes1-ops/FitChallenge.git
cd FitChallenge
```

Instalar as dependências do frontend

Na pasta principal do projeto, execute:

```bash
npm install
```

Instalar as dependências do backend

Entre na pasta backend:

```bash
cd backend
npm install
```

 Iniciar o backend

Ainda dentro da pasta backend, execute:

```bash
node server.js
```

O servidor será iniciado na porta 3000.

 Configurar o endereço da API

No arquivo `App.js`, configure o endereço da API utilizando o IP local do computador:

```javascript
const API_URL = 'http://IP_DO_COMPUTADOR:3000';
```

Substitua `IP_DO_COMPUTADOR` pelo endereço IP da máquina que está executando o backend.

 Iniciar o aplicativo mobile

Abra outro terminal na pasta principal do projeto e execute:

```bash
npx expo start
```

Depois, utilize o aplicativo Expo Go para escanear o QR Code e abrir o FitChallenge no celular.

 Repositório

Código-fonte disponível no GitHub:

https://github.com/nhaygomes1-ops/FitChallenge

 Considerações finais

O FitChallenge foi desenvolvido como projeto acadêmico, com o propósito de aplicar conhecimentos de desenvolvimento de aplicações móveis, integração entre frontend e backend, persistência de dados, consumo de API externa e utilização de recursos nativos de dispositivos móveis.
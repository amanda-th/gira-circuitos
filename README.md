# gira

aplicativo web leve de treinos em circuito só com o peso do corpo (ou improvisando com cadeira, livro e parede), com estética **frutiger aero / web 2.0** e layout responsivo para celular e computador.

**[acessar o aplicativo ao vivo → https://amanda-th.github.io/gira-circuitos/](https://amanda-th.github.io/gira-circuitos/)**

***

## prévia

<table>
  <tr>
    <td align="center" width="68%">
      <img src="assets/readme/home-desktop.jpg" alt="tela inicial no computador" />
      <br /><sub><b>computador</b>: grade estilo catálogo e estatísticas em largura total</sub>
    </td>
    <td align="center" width="32%">
      <img src="assets/readme/home-mobile.jpeg" alt="tela inicial no celular" />
      <br /><sub><b>celular</b>: layout compacto pensado para uso com uma mão</sub>
    </td>
  </tr>
</table>

### animações procedurais em código

todas as animações dos exercícios são geradas em tempo real em svg (cinemática inversa e direta com interpolação cúbica suave), sem depender de vídeos ou bibliotecas pesadas:

<p align="center">
  <img src="assets/readme/animacoes.gif" alt="demonstração das animações procedurais dos exercícios" />
</p>

### detalhes do treino, player e temas

<table>
  <tr>
    <td align="center" width="50%">
      <img src="assets/readme/treino-detalhes.jpg" alt="detalhes do treino com cards dos exercícios e desafio final" />
      <br /><sub><b>detalhes do treino</b>: cards viráveis, lados direito e esquerdo e desafio final da prancha</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/readme/player-preparo.jpg" alt="player de treino em modo widescreen" />
      <br /><sub><b>player guiado</b>: timer circular, bipes e dicas de postura faladas por voz</sub>
    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <img src="assets/readme/player-dica.png" alt="card virado mostrando dica durante o treino" />
      <br /><sub><b>card virável no player</b>: toque para ver a dica e a foto de referência a qualquer momento</sub>
    </td>
    <td align="center" width="50%">
      <img src="assets/readme/temas.png" alt="seletor de temas de cores" width="340" />
      <br /><sub><b>4 temas de cores</b>: lagoa, lime, pêssego e chiclete</sub>
    </td>
  </tr>
</table>

***

## funcionalidades

* **18 treinos organizados por categoria**: corpo todo, superiores, inferiores, cardio, abdominais, glúteo e abs, improvisado em casa e alongamentos depois do treino, além do desafio final de prancha nos circuitos.
* **animações procedurais em svg**: bonequinho animado em código (ik e fk com interpolação hermite monotônica), com cards viráveis mostrando fotos de referência e dicas de execução.
* **lado direito, esquerdo e alternado explícitos**: exercícios unilaterais divididos em direita e esquerda nos treinos e alongamentos.
* **player guiado por voz e som**:
  * pausas fixas nos circuitos (10 segundos por padrão, configurável) entre exercícios, entre voltas e antes do desafio final.
  * narração em português (web speech api) anunciando o exercício, o próximo passo e **dicas de postura no meio da execução**.
  * bipes de contagem regressiva e bloqueio de tela ativa (wake lock).
* **estatísticas e calorias**: acompanha treinos na semana, minutos, estimativa de gasto calórico (`~kcal` por treino e acumulado semanal) e total histórico.
* **configurações personalizadas**: visualização prévia dos 4 temas (`lagoa`, `lime`, `pêssego` e `chiclete`), escolha de tempo fixo para exercício e pausa nos circuitos, além de sair ou excluir a conta.
* **login e sincronização na nuvem (firebase)**: login com google ou email e senha via firebase authentication e histórico sincronizado por usuário no cloud firestore, com funcionamento offline automático em `localStorage`.
* **layout adaptativo**: visual mobile compacto com barra de categorias deslizável no celular e grade estilo catálogo com player widescreen no computador.

## estrutura do projeto

```text
circuitos/
  index.html                    # página principal (entrada do github pages)
  firebase.json                 # configuração de auth e firestore rules
  assets/
    img/                        # fotos de referência dos exercícios
    readme/                     # prints e gif de demonstração do readme
  config/
    firebase-config.js          # configuração pública do app web no firebase
    firebase-config.example.js
  css/
    style.css                   # estilos, temas e responsividade mobile e desktop
  firebase/
    firestore.rules             # regras de segurança do cloud firestore
  js/
    app.js                      # motor de animação svg, telas, player e voz
    cloud.js                    # integração firebase auth e firestore
    exercises.js                # catálogo de exercícios, animações e dicas
    workouts.js                 # definição dos treinos e cálculo de tempo e kcal
    vendor/
      body-muscles.umd.min.js   # biblioteca de mapa muscular anatômico (apache 2.0)
  tools/
    debug.html                  # visualizador de frames de todas as animações
```

## como rodar localmente

por usar módulos es (`js/cloud.js`) e firebase authentication, abra o projeto com um servidor http local (em vez de `file://`):

```bash
# exemplo com node.js
npx serve .

# ou com python
python -m http.server 5500
```

depois acesse `http://localhost:3000` (ou `http://localhost:5500`) no navegador.

para inspecionar os frames das animações individualmente, abra `/tools/debug.html` (ou `/tools/debug.html?ids=squat,climbers` para filtrar exercícios específicos).

## configuração do firebase (opcional)

o aplicativo funciona normalmente sem firebase salvando o histórico no navegador (`localStorage`). para ativar login e sincronização na nuvem:

1. crie um projeto no [console do firebase](https://console.firebase.google.com/) (o plano gratuito **spark** já cobre auth e firestore).
2. ative **authentication** (provedores *google* e *email e senha*) e **cloud firestore**.
3. copie `config/firebase-config.example.js` para `config/firebase-config.js` e preencha com as credenciais públicas do seu app web.
4. publique as regras de segurança:
   ```bash
   npx -y firebase-tools@latest deploy --only firestore:rules
   ```
5. em **authentication → settings → authorized domains**, adicione o domínio onde o site está hospedado (ex.: `amanda-th.github.io` para github pages, ou `127.0.0.1` se usar live server).

> **segurança**: as chaves em `config/firebase-config.js` são identificadores públicos do sdk web. a proteção dos dados é garantida pelas regras em `firebase/firestore.rules`, que isolam cada usuário ao próprio histórico (`users/{uid}/history`) com validação estrita de campos e limites. nunca suba chaves privadas de *service account* ou arquivos `.env`.

## créditos

* **[body-muscles](https://github.com/vulovix/body-muscles)** ([documentação](https://vulovix.github.io/body-muscles/)) criado por **vulovix**, distribuído sob licença **apache 2.0**, utilizado para renderizar o mapa muscular anatômico na ficha dos exercícios.

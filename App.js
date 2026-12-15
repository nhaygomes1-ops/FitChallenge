
import React, { useEffect, useState } from 'react';

import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
  Alert,
  StatusBar,
  Image,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';

import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Notifications from 'expo-notifications';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});

// CONFIGURAÇÕES
const API_URL = 'http://192.168.18.206:3000';
const WGER_URL = 'https://wger.de/api/v2/exerciseinfo/?limit=100';

// IDENTIDADE VISUAL FITCHALLENGE
const FUNDO = '#111111';
const CARD = '#1C1A1B';
const ROSA = '#D8A0B5';
const ROSA_ESCURO = '#704657';
const DOURADO = '#D4AF37';
const TEXTO = '#FFFFFF';
const CINZA = '#B8ADB2';

export default function App() {
  const [tela, setTela] = useState('inicio');

  const [treinos, setTreinos] = useState([]);
  const [carregando, setCarregando] = useState(false);

  const [exercicio, setExercicio] = useState('');
  const [grupo, setGrupo] = useState('Peito');
  const [series, setSeries] = useState('');
  const [carga, setCarga] = useState('');
  const [observacao, setObservacao] = useState('');
  const [fotoUri, setFotoUri] = useState(null);

  // FILTROS
  const [buscaTreino, setBuscaTreino] = useState('');
  const [filtroGrupo, setFiltroGrupo] = useState('Todos');
  const [filtroStatus, setFiltroStatus] = useState('Todos');

  // GPS
  const [localGps, setLocalGps] = useState('');
  const [buscandoGps, setBuscandoGps] = useState(false);

  // NOTIFICAÇÕES
  const [lembreteAtivo, setLembreteAtivo] = useState(false);

  // BIBLIOTECA
  const [biblioteca, setBiblioteca] = useState([]);
  const [carregandoBiblioteca, setCarregandoBiblioteca] = useState(false);
  const [buscaExercicio, setBuscaExercicio] = useState('');
  const [bibliotecaCarregada, setBibliotecaCarregada] = useState(false);
  const [erroBiblioteca, setErroBiblioteca] = useState('');

  // CARREGAR TREINOS
  async function carregarTreinos() {
    setCarregando(true);

    try {
      const resposta = await fetch(`${API_URL}/treinos`);

      if (!resposta.ok) {
        throw new Error('Erro ao carregar treinos.');
      }

      const dados = await resposta.json();
      setTreinos(Array.isArray(dados) ? dados : []);

    } catch (erro) {
      Alert.alert(
        'Erro de conexão',
        'Confira se o backend está ligado e se o celular e computador estão no mesmo Wi-Fi.'
      );

    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    carregarTreinos();
  }, []);

  // CARREGAR BIBLIOTECA WGER
  async function carregarBiblioteca() {
    if (bibliotecaCarregada || carregandoBiblioteca) return;

    try {
      setCarregandoBiblioteca(true);
      setErroBiblioteca('');

      let proximaPagina = WGER_URL;
      let exerciciosEncontrados = [];
      let paginas = 0;

      while (proximaPagina && paginas < 10) {
        const resposta = await fetch(proximaPagina);

        if (!resposta.ok) {
          throw new Error('Não foi possível acessar a API wger.');
        }

        const dados = await resposta.json();

        exerciciosEncontrados = [
          ...exerciciosEncontrados,
          ...(dados.results || []),
        ];

        proximaPagina = dados.next;
        paginas++;
      }

      const organizados = exerciciosEncontrados
        .map(item => {
          const traducoes = item.translations || [];

          const traducaoPortugues = traducoes.find(
            traducao => traducao.language === 7
          );

          const traducao = traducaoPortugues || traducoes[0];
          const imagens = item.images || [];

          return {
            id: item.id,
            nome: traducao?.name || `Exercício ${item.id}`,
            descricao: traducao?.description || '',
            categoria: item.category?.name || 'Não informada',
            equipamentos:
              (item.equipment || []).map(e => e.name).join(', ') ||
              'Não informado',
            musculos:
              (item.muscles || []).map(m => m.name).join(', ') ||
              'Não informado',
            imagem: imagens.length > 0 ? imagens[0].image : null,
          };
        })
        .filter(item => item.nome);

      setBiblioteca(organizados);
      setBibliotecaCarregada(true);

      if (organizados.length === 0) {
        setErroBiblioteca('Nenhum exercício foi encontrado na API.');
      }

    } catch (erro) {
      console.log('Erro na biblioteca:', erro);

      setErroBiblioteca(
        'Não foi possível carregar os exercícios. Verifique sua internet e tente novamente.'
      );

    } finally {
      setCarregandoBiblioteca(false);
    }
  }

  // CÂMERA
  async function tirarFoto() {
    try {
      const permissao =
        await ImagePicker.requestCameraPermissionsAsync();

      if (!permissao.granted) {
        Alert.alert(
          'Permissão necessária',
          'Autorize o acesso à câmera.'
        );
        return;
      }

      const resultado = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.7,
      });

      if (
        !resultado.canceled &&
        resultado.assets &&
        resultado.assets.length > 0
      ) {
        setFotoUri(resultado.assets[0].uri);
      }

    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível abrir a câmera: ' + erro.message);
    }
  }

  // GPS
  async function obterLocalizacao() {
    try {
      setBuscandoGps(true);

      const permissao =
        await Location.requestForegroundPermissionsAsync();

      if (permissao.status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Autorize o acesso à localização nas configurações do iPhone.'
        );
        return;
      }

      const servicosAtivos =
        await Location.hasServicesEnabledAsync();

      if (!servicosAtivos) {
        Alert.alert(
          'GPS desativado',
          'Ative os serviços de localização do iPhone e tente novamente.'
        );
        return;
      }

      const localizacao = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });

      const latitude = localizacao.coords.latitude;
      const longitude = localizacao.coords.longitude;

      const coordenadas =
        `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;

      setLocalGps(coordenadas);

      Alert.alert(
        'Localização obtida!',
        `Latitude: ${latitude.toFixed(6)}\nLongitude: ${longitude.toFixed(6)}`
      );

    } catch (erro) {
      Alert.alert(
        'Erro no GPS',
        'Não foi possível obter a localização. Tente novamente.'
      );

    } finally {
      setBuscandoGps(false);
    }
  }

  // NOTIFICAÇÕES
  async function prepararNotificacoes() {
    try {
      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('lembretes', {
          name: 'Lembretes de treino',
          importance: Notifications.AndroidImportance.MAX,
          vibrationPattern: [0, 250, 250, 250],
          sound: 'default',
        });
      }

      const permissaoAtual =
        await Notifications.getPermissionsAsync();

      let status = permissaoAtual.status;

      if (status !== 'granted') {
        const novaPermissao =
          await Notifications.requestPermissionsAsync();

        status = novaPermissao.status;
      }

      if (status !== 'granted') {
        Alert.alert(
          'Permissão necessária',
          'Autorize as notificações nas configurações do celular.'
        );
        return false;
      }

      return true;

    } catch (erro) {
      Alert.alert(
        'Erro',
        'Não foi possível solicitar a permissão de notificações.'
      );
      return false;
    }
  }

  async function testarNotificacao() {
    try {
      const permitido = await prepararNotificacoes();

      if (!permitido) return;

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'FitChallenge 💪',
          body: 'Está na hora de cuidar da sua saúde. Vamos treinar!',
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
          seconds: 10,
          channelId: 'lembretes',
        },
      });

      Alert.alert(
        'Notificação programada!',
        'Você receberá um aviso de teste em 10 segundos.'
      );

    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível programar a notificação.');
    }
  }

  // LEMBRETE DIÁRIO ÀS 16H
  async function ativarLembrete() {
    try {
      const permitido = await prepararNotificacoes();

      if (!permitido) return;

      await Notifications.cancelAllScheduledNotificationsAsync();

      await Notifications.scheduleNotificationAsync({
        content: {
          title: 'Hora do treino! 💪',
          body: 'Não esqueça de realizar suas atividades no FitChallenge!',
          sound: 'default',
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.DAILY,
          hour: 16,
          minute: 0,
          channelId: 'lembretes',
        },
      });

      setLembreteAtivo(true);

      Alert.alert(
        'Lembrete ativado!',
        'Você receberá uma notificação todos os dias às 16h.'
      );

    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível ativar o lembrete.');
    }
  }

  async function desativarLembrete() {
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();

      setLembreteAtivo(false);

      Alert.alert(
        'Lembrete desativado',
        'As notificações programadas foram canceladas.'
      );

    } catch (erro) {
      Alert.alert('Erro', 'Não foi possível cancelar as notificações.');
    }
  }

  // CADASTRAR TREINO
  async function cadastrarTreino() {
    if (!exercicio.trim() || !series.trim()) {
      Alert.alert(
        'Atenção',
        'Preencha o exercício e as séries.'
      );
      return;
    }

    try {
      const resposta = await fetch(`${API_URL}/treinos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          exercicio,
          grupo_muscular: grupo,
          series_reps: series,
          carga_kg: Number(carga) || 0,
          observacao,
          foto_uri: fotoUri,
          local_gps: localGps || null,
        }),
      });

      const texto = await resposta.text();
      let dados = {};

      try {
        dados = texto ? JSON.parse(texto) : {};
      } catch {
        throw new Error('O servidor retornou uma resposta inválida ao cadastrar.');
      }

      if (!resposta.ok) {
        throw new Error(dados.erro || 'Erro ao cadastrar treino.');
      }

      Alert.alert('Sucesso!', 'Treino cadastrado com sucesso.');

      setExercicio('');
      setGrupo('Peito');
      setSeries('');
      setCarga('');
      setObservacao('');
      setFotoUri(null);
      setLocalGps('');

      await carregarTreinos();
      setTela('treinos');

    } catch (erro) {
      Alert.alert('Erro', erro.message);
    }
  }

  // ALTERAR CONCLUSÃO DO TREINO
  async function alterarStatus(treino) {
    try {
      const resposta = await fetch(
        `${API_URL}/treinos/${treino.id}`,
        {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            concluido: treino.concluido ? 0 : 1,
          }),
        }
      );

      if (!resposta.ok) {
        throw new Error('Erro ao atualizar treino.');
      }

      await carregarTreinos();

    } catch (erro) {
      Alert.alert('Erro', erro.message);
    }
  }

  // EXCLUIR EXERCÍCIO CADASTRADO
  function excluirTreino(treino) {
    Alert.alert(
      'Excluir exercício',
      `Tem certeza que deseja excluir "${treino.exercicio}"? Essa ação não poderá ser desfeita.`,
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Excluir',
          style: 'destructive',
          onPress: async () => {
            try {
              const resposta = await fetch(
                `${API_URL}/treinos/${treino.id}`,
                {
                  method: 'DELETE',
                  headers: {
                    Accept: 'application/json',
                  },
                }
              );

              const texto = await resposta.text();
              let dados = {};

              try {
                dados = texto ? JSON.parse(texto) : {};
              } catch {
                throw new Error(
                  `O servidor retornou uma resposta inválida (HTTP ${resposta.status}). Verifique se a rota DELETE está configurada no backend.`
                );
              }

              if (!resposta.ok) {
                throw new Error(
                  dados.erro || 'Não foi possível excluir o exercício.'
                );
              }

              await carregarTreinos();

              Alert.alert(
                'Exercício excluído!',
                'O exercício foi removido da sua lista com sucesso.'
              );

            } catch (erro) {
              Alert.alert('Erro ao excluir', erro.message);
            }
          },
        },
      ]
    );
  }

  // SELECIONAR EXERCÍCIO DA BIBLIOTECA
  function selecionarExercicio(item) {
    Alert.alert(
      item.nome,
      'Deseja utilizar este exercício no seu cadastro?',
      [
        {
          text: 'Cancelar',
          style: 'cancel',
        },
        {
          text: 'Cadastrar',
          onPress: () => {
            setExercicio(item.nome);
            setObservacao(
              item.descricao.replace(/<[^>]*>/g, '').trim()
            );
            setTela('cadastro');
          },
        },
      ]
    );
  }

  // ESTATÍSTICAS
  const concluidos = treinos.filter(
    item => Number(item.concluido) === 1
  ).length;

  const pendentes = treinos.length - concluidos;

  const percentual = treinos.length > 0
    ? Math.round((concluidos / treinos.length) * 100)
    : 0;

  // FILTROS DOS TREINOS
  const treinosFiltrados = treinos.filter(item => {
    const nome = (item.exercicio || '').toLowerCase();
    const grupoMuscular = (item.grupo_muscular || '').toLowerCase();
    const pesquisa = buscaTreino.toLowerCase().trim();

    const correspondeBusca =
      nome.includes(pesquisa) || grupoMuscular.includes(pesquisa);

    const correspondeGrupo =
      filtroGrupo === 'Todos' ||
      item.grupo_muscular === filtroGrupo;

    const correspondeStatus =
      filtroStatus === 'Todos' ||
      (filtroStatus === 'Concluídos' &&
        Number(item.concluido) === 1) ||
      (filtroStatus === 'Pendentes' &&
        Number(item.concluido) !== 1);

    return correspondeBusca && correspondeGrupo && correspondeStatus;
  });

  // FILTRO DA BIBLIOTECA
  const exerciciosFiltrados = biblioteca.filter(item =>
    item.nome.toLowerCase().includes(buscaExercicio.toLowerCase()) ||
    item.categoria.toLowerCase().includes(buscaExercicio.toLowerCase()) ||
    item.musculos.toLowerCase().includes(buscaExercicio.toLowerCase())
  );

  // COMPONENTE DE BOTÃO
  function Botao({
    titulo,
    acao,
    desabilitado = false,
    secundario = false,
  }) {
    return (
      <TouchableOpacity
        style={[
          styles.botao,
          secundario && styles.botaoSecundario,
          desabilitado && styles.botaoDesabilitado,
        ]}
        onPress={acao}
        disabled={desabilitado}
        activeOpacity={0.8}
      >
        <Text style={[
          styles.textoBotao,
          secundario && styles.textoBotaoSecundario,
        ]}>
          {titulo}
        </Text>
      </TouchableOpacity>
    );
  }

  // COMPONENTE DE FILTRO
  function Filtro({ titulo, selecionado, acao }) {
    return (
      <TouchableOpacity
        style={[
          styles.filtroBotao,
          selecionado && styles.filtroSelecionado,
        ]}
        onPress={acao}
        activeOpacity={0.8}
      >
        <Text style={[
          styles.filtroTexto,
          selecionado && styles.filtroTextoSelecionado,
        ]}>
          {titulo}
        </Text>
      </TouchableOpacity>
    );
  }

  const propriedadesScroll = {
    keyboardShouldPersistTaps: 'handled',
    keyboardDismissMode: 'none',
    showsVerticalScrollIndicator: false,
  };

  // TELA INICIAL
  function Inicio() {
    return (
      <ScrollView {...propriedadesScroll}>
        <View style={styles.cabecalhoInicio}>
          <View>
            <Text style={styles.subtitulo}>SEU TREINO. SUA EVOLUÇÃO.</Text>
            <Text style={styles.tituloPrincipal}>FitChallenge</Text>
          </View>

          <View style={styles.logoPequeno}>
            <Text style={styles.logoTexto}>FC</Text>
          </View>
        </View>

        <View style={styles.banner}>
          <Text style={styles.bannerEtiqueta}>FOCO NO SEU OBJETIVO</Text>

          <Text style={styles.bannerTitulo}>
            Supere seus limites!
          </Text>

          <Text style={styles.bannerTexto}>
            Organize seus treinos e acompanhe sua evolução diariamente.
          </Text>

          <TouchableOpacity
            style={styles.bannerBotao}
            onPress={() => setTela('cadastro')}
          >
            <Text style={styles.bannerBotaoTexto}>
              COMEÇAR AGORA →
            </Text>
          </TouchableOpacity>

          <View style={styles.bannerDecoracao}>
            <Text style={styles.bannerEmoji}>💪</Text>
          </View>
        </View>

        <Text style={styles.secao}>Seu desempenho</Text>

        <View style={styles.estatisticas}>
          <View style={styles.cardEstatistica}>
            <Text style={styles.iconeEstatistica}>🏋️</Text>
            <Text style={styles.numero}>{treinos.length}</Text>
            <Text style={styles.cardTexto}>Treinos</Text>
          </View>

          <View style={styles.cardEstatistica}>
            <Text style={styles.iconeEstatistica}>✓</Text>
            <Text style={styles.numero}>{concluidos}</Text>
            <Text style={styles.cardTexto}>Concluídos</Text>
          </View>

          <View style={styles.cardEstatistica}>
            <Text style={styles.iconeEstatistica}>⏳</Text>
            <Text style={styles.numero}>{pendentes}</Text>
            <Text style={styles.cardTexto}>Pendentes</Text>
          </View>
        </View>

        <View style={styles.progressoCard}>
          <View style={styles.linhaEntre}>
            <Text style={styles.progressoTitulo}>Progresso geral</Text>
            <Text style={styles.progressoPercentual}>{percentual}%</Text>
          </View>

          <View style={styles.barraFundo}>
            <View
              style={[
                styles.barraProgresso,
                { width: `${percentual}%` },
              ]}
            />
          </View>

          <Text style={styles.dicaProgresso}>
            Continue treinando para alcançar seus objetivos.
          </Text>
        </View>

        <Text style={styles.secao}>Acesso rápido</Text>

        <TouchableOpacity
          style={styles.atalhoCard}
          onPress={() => {
            setTela('treinos');
            carregarTreinos();
          }}
        >
          <Text style={styles.atalhoIcone}>📋</Text>
          <View style={styles.atalhoConteudo}>
            <Text style={styles.atalhoTitulo}>Meus treinos</Text>
            <Text style={styles.atalhoDescricao}>
              Consulte e organize suas atividades.
            </Text>
          </View>
          <Text style={styles.seta}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.atalhoCard}
          onPress={() => setTela('cadastro')}
        >
          <Text style={styles.atalhoIcone}>＋</Text>
          <View style={styles.atalhoConteudo}>
            <Text style={styles.atalhoTitulo}>Novo treino</Text>
            <Text style={styles.atalhoDescricao}>
              Cadastre uma nova atividade.
            </Text>
          </View>
          <Text style={styles.seta}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.atalhoCard}
          onPress={() => {
            setTela('biblioteca');
            carregarBiblioteca();
          }}
        >
          <Text style={styles.atalhoIcone}>🏋️</Text>
          <View style={styles.atalhoConteudo}>
            <Text style={styles.atalhoTitulo}>Biblioteca</Text>
            <Text style={styles.atalhoDescricao}>
              Descubra novos exercícios.
            </Text>
          </View>
          <Text style={styles.seta}>›</Text>
        </TouchableOpacity>

        <Text style={styles.secao}>Lembretes de treino</Text>

        <View style={styles.lembreteCard}>
          <Text style={styles.lembreteTitulo}>
            🔔 Não perca seu horário!
          </Text>

          <Text style={styles.lembreteDescricao}>
            Receba um lembrete diário às 16h para manter sua rotina.
          </Text>

          <Botao
            titulo="Testar notificação (10 segundos)"
            acao={testarNotificacao}
            secundario
          />

          <Botao
            titulo={
              lembreteAtivo
                ? 'Desativar lembrete diário'
                : 'Ativar lembrete diário (16h)'
            }
            acao={
              lembreteAtivo
                ? desativarLembrete
                : ativarLembrete
            }
          />

          {lembreteAtivo && (
            <Text style={styles.lembreteTexto}>
              ✓ Lembrete diário ativado para as 16h.
            </Text>
          )}
        </View>

        <View style={styles.rodape}>
          <Text style={styles.rodapeTexto}>
            FITCHALLENGE • SUA EVOLUÇÃO COMEÇA AQUI
          </Text>
        </View>
      </ScrollView>
    );
  }

  // TELA MEUS TREINOS
  function Treinos() {
    return (
      <ScrollView {...propriedadesScroll}>
        <View style={styles.cabecalhoTela}>
          <Text style={styles.subtitulo}>ACOMPANHE SUA ROTINA</Text>
          <Text style={styles.titulo}>Meus treinos</Text>
          <Text style={styles.descricao}>
            Consulte, pesquise e organize suas atividades.
          </Text>
        </View>

        <View style={styles.resumoTreinos}>
          <View>
            <Text style={styles.resumoNumero}>{treinos.length}</Text>
            <Text style={styles.resumoLegenda}>Cadastrados</Text>
          </View>

          <View style={styles.resumoDivisor} />

          <View>
            <Text style={styles.resumoNumero}>{concluidos}</Text>
            <Text style={styles.resumoLegenda}>Concluídos</Text>
          </View>

          <View style={styles.resumoDivisor} />

          <View>
            <Text style={styles.resumoNumero}>{pendentes}</Text>
            <Text style={styles.resumoLegenda}>Pendentes</Text>
          </View>
        </View>

        <Text style={styles.rotulo}>Pesquisar exercício</Text>

        <TextInput
          style={styles.inputBusca}
          placeholder="Digite o nome ou grupo muscular..."
          placeholderTextColor="#8E8589"
          value={buscaTreino}
          onChangeText={setBuscaTreino}
          autoCorrect={false}
        />

        <Text style={styles.rotulo}>Grupo muscular</Text>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.listaFiltros}
        >
          {['Todos', 'Peito', 'Pernas', 'Costas', 'Braços', 'Cardio'].map(g => (
            <Filtro
              key={g}
              titulo={g}
              selecionado={filtroGrupo === g}
              acao={() => setFiltroGrupo(g)}
            />
          ))}
        </ScrollView>

        <Text style={styles.rotulo}>Situação do treino</Text>

        <View style={styles.linhaFiltros}>
          {['Todos', 'Pendentes', 'Concluídos'].map(s => (
            <Filtro
              key={s}
              titulo={s}
              selecionado={filtroStatus === s}
              acao={() => setFiltroStatus(s)}
            />
          ))}
        </View>

        <View style={styles.linhaEntre}>
          <Text style={styles.resultadoTexto}>
            {treinosFiltrados.length} resultado(s)
          </Text>

          <TouchableOpacity
            onPress={() => {
              setBuscaTreino('');
              setFiltroGrupo('Todos');
              setFiltroStatus('Todos');
            }}
          >
            <Text style={styles.limparTexto}>Limpar filtros</Text>
          </TouchableOpacity>
        </View>

        <Botao
          titulo="↻ Atualizar lista"
          acao={carregarTreinos}
          secundario
        />

        {carregando ? (
          <ActivityIndicator
            size="large"
            color={ROSA}
            style={styles.carregando}
          />
        ) : treinosFiltrados.length === 0 ? (
          <View style={styles.vazioCard}>
            <Text style={styles.vazioIcone}>🔎</Text>
            <Text style={styles.vazioTitulo}>
              Nenhum treino encontrado
            </Text>
            <Text style={styles.vazioTexto}>
              Tente mudar os filtros ou cadastre uma nova atividade.
            </Text>
          </View>
        ) : (
          treinosFiltrados.map(item => (
            <View style={styles.treinoCard} key={item.id}>
              <View style={styles.linhaEntre}>
                <Text style={styles.treinoCategoria}>
                  {item.grupo_muscular || 'Treino'}
                </Text>

                <View style={[
                  styles.statusEtiqueta,
                  Number(item.concluido) === 1
                    ? styles.statusConcluido
                    : styles.statusPendente,
                ]}>
                  <Text style={styles.statusEtiquetaTexto}>
                    {Number(item.concluido) === 1
                      ? '✓ Concluído'
                      : 'Pendente'}
                  </Text>
                </View>
              </View>

              <Text style={styles.treinoNome}>
                {item.exercicio}
              </Text>

              {item.foto_uri ? (
                <Image
                  source={{ uri: item.foto_uri }}
                  style={styles.fotoTreino}
                  resizeMode="cover"
                />
              ) : null}

              <View style={styles.infoTreinoLinha}>
                <Text style={styles.infoTreinoItem}>
                  🔁 {item.series_reps || 'Não informado'}
                </Text>
                <Text style={styles.infoTreinoItem}>
                  ⚖️ {item.carga_kg || 0} kg
                </Text>
              </View>

              {item.observacao ? (
                <Text style={styles.treinoInfo}>
                  📝 {item.observacao}
                </Text>
              ) : null}

              <Text style={styles.treinoInfo}>
                📍 {item.local_gps || 'Localização não registrada'}
              </Text>

              <TouchableOpacity
                style={[
                  styles.statusBotao,
                  Number(item.concluido) === 1 &&
                    styles.statusBotaoConcluido,
                ]}
                onPress={() => alterarStatus(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.statusTexto}>
                  {Number(item.concluido) === 1
                    ? '↺ Marcar como pendente'
                    : '✓ Marcar como concluído'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.botaoExcluir}
                onPress={() => excluirTreino(item)}
                activeOpacity={0.8}
              >
                <Text style={styles.textoBotaoExcluir}>
                  🗑 Excluir exercício
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}

        <Botao
          titulo="+ Cadastrar novo treino"
          acao={() => setTela('cadastro')}
        />
      </ScrollView>
    );
  }

  // TELA DE CADASTRO
  function Cadastro() {
    return (
      <ScrollView
        {...propriedadesScroll}
        contentContainerStyle={styles.conteudoCadastro}
      >
        <Text style={styles.subtitulo}>REGISTRE SUA EVOLUÇÃO</Text>
        <Text style={styles.titulo}>Novo treino</Text>

        <Text style={styles.descricao}>
          Preencha os dados da sua atividade.
        </Text>

        <View style={styles.formularioCard}>
          <Text style={styles.rotulo}>Nome do exercício *</Text>

          <TextInput
            style={styles.input}
            placeholder="Ex: Supino reto"
            placeholderTextColor="#8E8589"
            value={exercicio}
            onChangeText={setExercicio}
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />

          <Text style={styles.rotulo}>Grupo muscular</Text>

          <View style={styles.grupos}>
            {['Peito', 'Pernas', 'Costas', 'Braços', 'Cardio'].map(g => (
              <TouchableOpacity
                key={g}
                style={[
                  styles.grupoBotao,
                  grupo === g && styles.grupoSelecionado,
                ]}
                onPress={() => setGrupo(g)}
              >
                <Text style={[
                  styles.grupoTexto,
                  grupo === g && styles.grupoTextoSelecionado,
                ]}>
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={styles.rotulo}>Séries e repetições *</Text>

          <TextInput
            style={styles.input}
            placeholder="Ex: 4x12"
            placeholderTextColor="#8E8589"
            value={series}
            onChangeText={setSeries}
            autoCorrect={false}
            returnKeyType="next"
            blurOnSubmit={false}
          />

          <Text style={styles.rotulo}>Carga em kg</Text>

          <TextInput
            style={styles.input}
            placeholder="Ex: 40"
            placeholderTextColor="#8E8589"
            keyboardType="numeric"
            value={carga}
            onChangeText={setCarga}
            returnKeyType="next"
            blurOnSubmit={false}
          />

          <Text style={styles.rotulo}>Observação</Text>

          <TextInput
            style={[styles.input, styles.inputGrande]}
            placeholder="Adicione uma observação..."
            placeholderTextColor="#8E8589"
            value={observacao}
            onChangeText={setObservacao}
            multiline
            textAlignVertical="top"
            autoCorrect={false}
            blurOnSubmit={false}
          />
        </View>

        <View style={styles.formularioCard}>
          <Text style={styles.secaoCard}>📸 Foto do exercício</Text>

          <Text style={styles.dicaFoto}>
            Registre uma imagem para acompanhar sua atividade.
          </Text>

          <Botao
            titulo="Abrir câmera e tirar foto"
            acao={tirarFoto}
          />

          {fotoUri ? (
            <View>
              <Image
                source={{ uri: fotoUri }}
                style={styles.fotoPreview}
                resizeMode="cover"
              />

              <Botao
                titulo="Remover foto"
                acao={() => setFotoUri(null)}
                secundario
              />
            </View>
          ) : (
            <View style={styles.fotoVazia}>
              <Text style={styles.fotoVaziaIcone}>📷</Text>
              <Text style={styles.dicaFoto}>
                Nenhuma foto selecionada.
              </Text>
            </View>
          )}
        </View>

        <View style={styles.formularioCard}>
          <Text style={styles.secaoCard}>📍 Localização GPS</Text>

          <Text style={styles.dicaFoto}>
            Registre o local onde realizou sua atividade.
          </Text>

          <Botao
            titulo={
              buscandoGps
                ? 'Obtendo localização...'
                : 'Obter minha localização'
            }
            acao={obterLocalizacao}
            desabilitado={buscandoGps}
          />

          {localGps ? (
            <View style={styles.gpsCard}>
              <Text style={styles.gpsTexto}>
                ✓ Localização capturada
              </Text>

              <Text style={styles.gpsCoordenadas}>
                {localGps}
              </Text>

              <TouchableOpacity onPress={() => setLocalGps('')}>
                <Text style={styles.removerGps}>
                  Remover localização
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={styles.dicaFoto}>
              Nenhuma localização registrada.
            </Text>
          )}
        </View>

        <Botao
          titulo="✓ Salvar treino"
          acao={cadastrarTreino}
        />

        <Text style={styles.avisoFormulario}>
          * Campos obrigatórios.
        </Text>
      </ScrollView>
    );
  }

  // BIBLIOTECA
  function Biblioteca() {
    return (
      <ScrollView {...propriedadesScroll}>
        <Text style={styles.subtitulo}>EXPLORE NOVOS MOVIMENTOS</Text>
        <Text style={styles.titulo}>Biblioteca</Text>

        <Text style={styles.descricao}>
          Encontre exercícios e adicione-os à sua rotina.
        </Text>

        <TextInput
          style={styles.inputBusca}
          placeholder="Pesquisar exercício ou músculo..."
          placeholderTextColor="#8E8589"
          value={buscaExercicio}
          onChangeText={setBuscaExercicio}
          autoCorrect={false}
        />

        <View style={{ marginTop: 18 }}>
          {carregandoBiblioteca ? (
            <View style={styles.carregando}>
              <ActivityIndicator size="large" color={ROSA} />
              <Text style={styles.descricao}>
                Carregando exercícios da API...
              </Text>
            </View>
          ) : erroBiblioteca ? (
            <View>
              <Text style={styles.erroTexto}>{erroBiblioteca}</Text>

              <Botao
                titulo="Tentar novamente"
                acao={() => {
                  setBibliotecaCarregada(false);
                  setErroBiblioteca('');
                  carregarBiblioteca();
                }}
              />
            </View>
          ) : (
            <>
              <Text style={styles.contadorBiblioteca}>
                {exerciciosFiltrados.length} exercícios encontrados
              </Text>

              {exerciciosFiltrados.length === 0 ? (
                <Text style={styles.descricao}>
                  Nenhum exercício corresponde à sua pesquisa.
                </Text>
              ) : (
                exerciciosFiltrados.map(item => (
                  <View key={item.id} style={styles.exercicioCard}>
                    {item.imagem ? (
                      <Image
                        source={{ uri: item.imagem }}
                        style={styles.imagemBiblioteca}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.imagemSemFoto}>
                        <Text style={styles.fotoVaziaIcone}>🏋️</Text>
                      </View>
                    )}

                    <Text style={styles.treinoNome}>{item.nome}</Text>

                    <Text style={styles.treinoInfo}>
                      Categoria: {item.categoria}
                    </Text>

                    <Text style={styles.treinoInfo}>
                      Músculos: {item.musculos}
                    </Text>

                    <Text style={styles.treinoInfo}>
                      Equipamentos: {item.equipamentos}
                    </Text>

                    {item.descricao ? (
                      <Text style={styles.descricaoExercicio}>
                        {item.descricao
                          .replace(/<[^>]*>/g, '')
                          .replace(/&nbsp;/g, ' ')
                          .trim()}
                      </Text>
                    ) : (
                      <Text style={styles.dicaFoto}>
                        Sem descrição disponível.
                      </Text>
                    )}

                    <Botao
                      titulo="+ Cadastrar este exercício"
                      acao={() => selecionarExercicio(item)}
                    />
                  </View>
                ))
              )}
            </>
          )}
        </View>
      </ScrollView>
    );
  }

  // MENU INFERIOR
  function ItemMenu({ nome, icone, destino }) {
    const ativo = tela === destino;

    return (
      <TouchableOpacity
        style={styles.itemMenu}
        onPress={() => {
          setTela(destino);

          if (destino === 'treinos') {
            carregarTreinos();
          }

          if (destino === 'biblioteca') {
            carregarBiblioteca();
          }
        }}
        activeOpacity={0.7}
      >
        <Text style={[
          styles.menuIcone,
          ativo && styles.menuAtivo,
        ]}>
          {icone}
        </Text>

        <Text style={[
          styles.menuTexto,
          ativo && styles.menuAtivo,
        ]}>
          {nome}
        </Text>

        {ativo && <View style={styles.menuIndicador} />}
      </TouchableOpacity>
    );
  }

  // ESTRUTURA PRINCIPAL
  // CORREÇÃO DO TECLADO:
  // As telas são chamadas diretamente, sem usar <Inicio />, <Cadastro /> etc.
  // Isso evita a remontagem dos campos TextInput a cada atualização do App.

  return (
    <View style={styles.container}>
      <StatusBar
        barStyle="light-content"
        backgroundColor={FUNDO}
      />

      <KeyboardAvoidingView
        style={styles.teclado}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.conteudo}>
          {tela === 'inicio' && Inicio()}
          {tela === 'treinos' && Treinos()}
          {tela === 'cadastro' && Cadastro()}
          {tela === 'biblioteca' && Biblioteca()}
        </View>

        <View style={styles.menu}>
          <ItemMenu nome="Início" icone="⌂" destino="inicio" />
          <ItemMenu nome="Treinos" icone="▤" destino="treinos" />
          <ItemMenu nome="Cadastro" icone="＋" destino="cadastro" />
          <ItemMenu nome="Biblioteca" icone="🏋" destino="biblioteca" />
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

// ESTILOS
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: FUNDO,
  },

  teclado: {
    flex: 1,
  },

  conteudo: {
    flex: 1,
    paddingHorizontal: 20,
    paddingTop: Platform.OS === 'ios' ? 55 : 35,
  },

  conteudoCadastro: {
    paddingBottom: 35,
  },

  cabecalhoInicio: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },

  subtitulo: {
    color: ROSA,
    fontSize: 11,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 7,
  },

  tituloPrincipal: {
    color: TEXTO,
    fontSize: 31,
    fontWeight: '900',
  },

  titulo: {
    color: TEXTO,
    fontSize: 29,
    fontWeight: '900',
    marginBottom: 10,
  },

  logoPequeno: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: '#30232A',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: DOURADO,
  },

  logoTexto: {
    color: DOURADO,
    fontSize: 22,
    fontWeight: '900',
  },

  descricao: {
    color: CINZA,
    fontSize: 14,
    lineHeight: 21,
    marginBottom: 18,
  },

  banner: {
    backgroundColor: '#35232C',
    padding: 22,
    borderRadius: 22,
    marginBottom: 22,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: ROSA_ESCURO,
  },

  bannerEtiqueta: {
    color: DOURADO,
    fontSize: 10,
    fontWeight: 'bold',
    letterSpacing: 1.5,
    marginBottom: 12,
  },

  bannerTitulo: {
    color: TEXTO,
    fontSize: 27,
    fontWeight: '900',
    maxWidth: '80%',
  },

  bannerTexto: {
    color: '#E7D5DC',
    fontSize: 14,
    marginTop: 10,
    lineHeight: 21,
    maxWidth: '85%',
  },

  bannerBotao: {
    backgroundColor: ROSA,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 10,
    alignSelf: 'flex-start',
    marginTop: 20,
  },

  bannerBotaoTexto: {
    color: '#24151C',
    fontSize: 12,
    fontWeight: '900',
  },

  bannerDecoracao: {
    position: 'absolute',
    right: -12,
    bottom: 5,
    opacity: 0.16,
  },

  bannerEmoji: {
    fontSize: 100,
  },

  secao: {
    color: TEXTO,
    fontSize: 19,
    fontWeight: '800',
    marginBottom: 13,
    marginTop: 13,
  },

  estatisticas: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 17,
  },

  cardEstatistica: {
    flex: 1,
    backgroundColor: CARD,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#3A3035',
  },

  iconeEstatistica: {
    fontSize: 19,
    marginBottom: 8,
    color: DOURADO,
  },

  numero: {
    color: ROSA,
    fontSize: 27,
    fontWeight: '900',
  },

  cardTexto: {
    color: CINZA,
    marginTop: 4,
    fontSize: 12,
  },

  progressoCard: {
    backgroundColor: CARD,
    borderRadius: 17,
    padding: 17,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#3A3035',
  },

  linhaEntre: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  progressoTitulo: {
    color: TEXTO,
    fontSize: 15,
    fontWeight: 'bold',
  },

  progressoPercentual: {
    color: DOURADO,
    fontSize: 18,
    fontWeight: '900',
  },

  barraFundo: {
    height: 9,
    backgroundColor: '#42383D',
    borderRadius: 10,
    overflow: 'hidden',
    marginTop: 13,
  },

  barraProgresso: {
    height: '100%',
    backgroundColor: ROSA,
    borderRadius: 10,
  },

  dicaProgresso: {
    color: CINZA,
    fontSize: 12,
    marginTop: 10,
  },

  atalhoCard: {
    backgroundColor: CARD,
    padding: 15,
    borderRadius: 15,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#3A3035',
  },

  atalhoIcone: {
    fontSize: 24,
    marginRight: 13,
    color: DOURADO,
  },

  atalhoConteudo: {
    flex: 1,
  },

  atalhoTitulo: {
    color: TEXTO,
    fontSize: 15,
    fontWeight: 'bold',
  },

  atalhoDescricao: {
    color: CINZA,
    fontSize: 12,
    marginTop: 4,
  },

  seta: {
    color: ROSA,
    fontSize: 28,
    fontWeight: 'bold',
  },

  lembreteCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3A3035',
  },

  lembreteTitulo: {
    color: TEXTO,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  lembreteDescricao: {
    color: CINZA,
    fontSize: 13,
    lineHeight: 20,
    marginBottom: 15,
  },

  botao: {
    backgroundColor: ROSA,
    padding: 15,
    borderRadius: 12,
    marginBottom: 11,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E6B9CA',
  },

  botaoSecundario: {
    backgroundColor: '#30252B',
    borderColor: ROSA_ESCURO,
  },

  botaoDesabilitado: {
    opacity: 0.5,
  },

  textoBotao: {
    color: '#24151C',
    fontSize: 14,
    fontWeight: '800',
  },

  textoBotaoSecundario: {
    color: ROSA,
  },

  cabecalhoTela: {
    marginBottom: 12,
  },

  resumoTreinos: {
    backgroundColor: CARD,
    borderRadius: 15,
    padding: 15,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    marginBottom: 18,
    borderWidth: 1,
    borderColor: '#3A3035',
  },

  resumoNumero: {
    color: ROSA,
    fontSize: 22,
    fontWeight: '900',
    textAlign: 'center',
  },

  resumoLegenda: {
    color: CINZA,
    fontSize: 10,
    marginTop: 4,
    textAlign: 'center',
  },

  resumoDivisor: {
    width: 1,
    height: 35,
    backgroundColor: '#51434A',
  },

  rotulo: {
    color: TEXTO,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 9,
    marginTop: 14,
  },

  inputBusca: {
    backgroundColor: CARD,
    color: TEXTO,
    padding: 15,
    borderRadius: 12,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#51434A',
  },

  listaFiltros: {
    flexGrow: 0,
    marginBottom: 5,
  },

  linhaFiltros: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  filtroBotao: {
    backgroundColor: CARD,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 20,
    marginRight: 7,
    marginBottom: 7,
    borderWidth: 1,
    borderColor: '#51434A',
  },

  filtroSelecionado: {
    backgroundColor: ROSA,
    borderColor: ROSA,
  },

  filtroTexto: {
    color: '#D6C9CE',
    fontSize: 12,
    fontWeight: 'bold',
  },

  filtroTextoSelecionado: {
    color: '#24151C',
  },

  resultadoTexto: {
    color: CINZA,
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 17,
    marginBottom: 10,
  },

  limparTexto: {
    color: DOURADO,
    fontSize: 12,
    fontWeight: 'bold',
    marginTop: 17,
    marginBottom: 10,
  },

  treinoCard: {
    backgroundColor: CARD,
    padding: 17,
    borderRadius: 17,
    marginBottom: 14,
    borderWidth: 1,
    borderColor: '#51404A',
  },

  treinoCategoria: {
    color: DOURADO,
    fontSize: 11,
    fontWeight: '900',
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 12,
  },

  treinoNome: {
    color: TEXTO,
    fontSize: 19,
    fontWeight: '900',
    marginBottom: 12,
  },

  treinoInfo: {
    color: '#D6C9CE',
    fontSize: 13,
    marginBottom: 8,
    lineHeight: 19,
  },

  infoTreinoLinha: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 10,
    flexWrap: 'wrap',
  },

  infoTreinoItem: {
    color: '#F0E5E9',
    fontSize: 13,
    backgroundColor: '#342A30',
    padding: 9,
    borderRadius: 8,
  },

  fotoTreino: {
    width: '100%',
    height: 180,
    borderRadius: 12,
    marginBottom: 13,
  },

  statusEtiqueta: {
    paddingVertical: 6,
    paddingHorizontal: 9,
    borderRadius: 20,
    marginBottom: 10,
  },

  statusConcluido: {
    backgroundColor: '#4B3D22',
  },

  statusPendente: {
    backgroundColor: '#49313B',
  },

  statusEtiquetaTexto: {
    color: TEXTO,
    fontSize: 10,
    fontWeight: 'bold',
  },

  statusBotao: {
    backgroundColor: ROSA,
    padding: 13,
    borderRadius: 10,
    marginTop: 10,
  },

  statusBotaoConcluido: {
    backgroundColor: '#51434A',
  },

  statusTexto: {
    color: '#24151C',
    textAlign: 'center',
    fontWeight: 'bold',
    fontSize: 13,
  },

  botaoExcluir: {
    backgroundColor: '#351D25',
    borderWidth: 1,
    borderColor: '#A85F78',
    padding: 13,
    borderRadius: 10,
    marginTop: 9,
    alignItems: 'center',
  },

  textoBotaoExcluir: {
    color: '#F0A9BF',
    fontSize: 13,
    fontWeight: 'bold',
  },

  vazioCard: {
    backgroundColor: CARD,
    borderRadius: 16,
    padding: 25,
    alignItems: 'center',
    marginVertical: 15,
    borderWidth: 1,
    borderColor: '#51404A',
  },

  vazioIcone: {
    fontSize: 35,
    marginBottom: 12,
  },

  vazioTitulo: {
    color: TEXTO,
    fontSize: 17,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  vazioTexto: {
    color: CINZA,
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },

  formularioCard: {
    backgroundColor: CARD,
    padding: 16,
    borderRadius: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#51404A',
  },

  secaoCard: {
    color: TEXTO,
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  input: {
    backgroundColor: '#171416',
    color: TEXTO,
    padding: 15,
    borderRadius: 11,
    fontSize: 14,
    borderWidth: 1,
    borderColor: '#51434A',
  },

  inputGrande: {
    height: 100,
    textAlignVertical: 'top',
  },

  grupos: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },

  grupoBotao: {
    backgroundColor: '#342A30',
    paddingVertical: 11,
    paddingHorizontal: 13,
    borderRadius: 9,
    borderWidth: 1,
    borderColor: '#51434A',
  },

  grupoSelecionado: {
    backgroundColor: ROSA,
    borderColor: ROSA,
  },

  grupoTexto: {
    color: '#E5D9DE',
    fontWeight: 'bold',
    fontSize: 12,
  },

  grupoTextoSelecionado: {
    color: '#24151C',
  },

  dicaFoto: {
    color: CINZA,
    fontSize: 12,
    marginBottom: 12,
    lineHeight: 19,
  },

  fotoPreview: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    marginBottom: 12,
  },

  fotoVazia: {
    backgroundColor: '#171416',
    padding: 20,
    alignItems: 'center',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#51434A',
  },

  fotoVaziaIcone: {
    fontSize: 35,
    marginBottom: 8,
  },

  gpsCard: {
    backgroundColor: '#30252B',
    padding: 15,
    borderRadius: 11,
    marginTop: 10,
    borderWidth: 1,
    borderColor: ROSA_ESCURO,
  },

  gpsTexto: {
    color: ROSA,
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
  },

  gpsCoordenadas: {
    color: TEXTO,
    fontSize: 13,
  },

  removerGps: {
    color: DOURADO,
    marginTop: 12,
    textDecorationLine: 'underline',
    fontSize: 12,
  },

  avisoFormulario: {
    color: CINZA,
    fontSize: 11,
    textAlign: 'center',
    marginTop: 4,
    marginBottom: 15,
  },

  lembreteTexto: {
    color: DOURADO,
    fontSize: 13,
    marginBottom: 10,
    textAlign: 'center',
  },

  menu: {
    backgroundColor: '#191617',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: 11,
    paddingBottom: Platform.OS === 'ios' ? 24 : 12,
    borderTopWidth: 1,
    borderTopColor: '#49353E',
  },

  itemMenu: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  menuIcone: {
    color: '#94858B',
    fontSize: 21,
    marginBottom: 3,
  },

  menuTexto: {
    color: '#94858B',
    fontSize: 10,
    fontWeight: 'bold',
  },

  menuAtivo: {
    color: ROSA,
  },

  menuIndicador: {
    width: 18,
    height: 3,
    borderRadius: 5,
    backgroundColor: DOURADO,
    marginTop: 5,
  },

  exercicioCard: {
    backgroundColor: CARD,
    padding: 15,
    borderRadius: 16,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: '#51404A',
  },

  imagemBiblioteca: {
    width: '100%',
    height: 190,
    borderRadius: 11,
    marginBottom: 13,
    backgroundColor: '#171416',
  },

  imagemSemFoto: {
    width: '100%',
    height: 120,
    borderRadius: 11,
    backgroundColor: '#342A30',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 13,
  },

  descricaoExercicio: {
    color: '#D6C9CE',
    fontSize: 13,
    lineHeight: 20,
    marginTop: 10,
    marginBottom: 15,
  },

  contadorBiblioteca: {
    color: DOURADO,
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 15,
  },

  carregando: {
    alignItems: 'center',
    padding: 25,
  },

  erroTexto: {
    color: '#F08DA4',
    fontSize: 14,
    marginBottom: 15,
  },

  rodape: {
    alignItems: 'center',
    paddingVertical: 20,
  },

  rodapeTexto: {
    color: '#85757C',
    fontSize: 9,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
});

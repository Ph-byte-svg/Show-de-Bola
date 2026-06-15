import { initializeApp } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-app.js";
import {
  getDatabase,
  ref,
  push,
  remove,
  set,
  onValue,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-database.js";

// =========================================================
// CONFIGURAÇÕES DO SEU APP WEB DO FIREBASE
// =========================================================
const firebaseConfig = {
  apiKey: "AIzaSyBzpZ4IjZb3sYpqKq303BdH8V8J_oeUPjs",
  authDomain: "escolinhashowdebola2026.firebaseapp.com",
  databaseURL: "https://escolinhashowdebola2026-default-rtdb.firebaseio.com",
  projectId: "escolinhashowdebola2026",
  storageBucket: "escolinhashowdebola2026.firebasestorage.app",
  messagingSenderId: "425052466051",
  appId: "1:425052466051:web:f49e8e98cd7d677d15a4b6",
  measurementId: "G-QPEGW2JVVX"
};

const firebaseConfigurado =
  firebaseConfig.apiKey !== "COLE_SUA_API_KEY_AQUI" &&
  firebaseConfig.messagingSenderId !== "COLE_SEU_MESSAGING_SENDER_ID_AQUI" &&
  firebaseConfig.appId !== "COLE_SEU_APP_ID_AQUI";

let db = null;

if (firebaseConfigurado) {
  const app = initializeApp(firebaseConfig);
  db = getDatabase(app);
} else {
  console.warn("Firebase ainda não configurado. Cole seu firebaseConfig no começo do script.js. Enquanto isso, o site usa localStorage.");
}

const formAluno = document.getElementById("formAluno");
const listaAlunos = document.getElementById("listaAlunos");
const listaChamada = document.getElementById("listaChamada");
const dataChamada = document.getElementById("dataChamada");
const filtroTurma = document.getElementById("filtroTurma");
const salvarChamada = document.getElementById("salvarChamada");
const exportarChamada = document.getElementById("exportarChamada");
const areaSistema = document.getElementById("areaSistema");

const totalAlunos = document.getElementById("totalAlunos");
const presentesHoje = document.getElementById("presentesHoje");
const faltasHoje = document.getElementById("faltasHoje");

let alunos = JSON.parse(localStorage.getItem("showDeBolaAlunos")) || [];
let chamadas = JSON.parse(localStorage.getItem("showDeBolaChamadas")) || {};

dataChamada.value = new Date().toISOString().split("T")[0];

function mostrarInicio() {
  areaSistema.classList.remove("ativo");

  document.querySelectorAll(".secao").forEach(secao => {
    secao.classList.remove("ativa");
  });

  document.getElementById("inicio").scrollIntoView({
    behavior: "smooth"
  });
}

function mostrarSecao(idSecao) {
  areaSistema.classList.add("ativo");

  document.querySelectorAll(".secao").forEach(secao => {
    secao.classList.remove("ativa");
  });

  document.getElementById(idSecao).classList.add("ativa");

  areaSistema.scrollIntoView({
    behavior: "smooth"
  });
}

function salvarDadosLocais() {
  localStorage.setItem("showDeBolaAlunos", JSON.stringify(alunos));
  localStorage.setItem("showDeBolaChamadas", JSON.stringify(chamadas));
}

function pegarStatusChamada(registroChamada) {
  if (typeof registroChamada === "object" && registroChamada !== null) {
    return registroChamada.status;
  }

  return registroChamada;
}

function formatarStatusParaExcel(status) {
  if (status === "presente") return "Presente";
  if (status === "falta") return "Falta";
  return "Não marcado";
}

function limparTextoCSV(valor) {
  if (valor === null || valor === undefined) return "";

  return String(valor)
    .replace(/"/g, '""')
    .replace(/\n/g, " ")
    .replace(/\r/g, " ");
}

function atualizarResumo() {
  const data = dataChamada.value;
  const chamadaDoDia = chamadas[data] || {};

  let presentes = 0;
  let faltas = 0;

  alunos.forEach(aluno => {
    const registroChamada = chamadaDoDia[aluno.id];
    const status = pegarStatusChamada(registroChamada);

    if (status === "presente") presentes++;
    if (status === "falta") faltas++;
  });

  totalAlunos.textContent = alunos.length;
  presentesHoje.textContent = presentes;
  faltasHoje.textContent = faltas;
}

async function cadastrarAluno(event) {
  event.preventDefault();

  const novoAluno = {
    nome: document.getElementById("nome").value.trim(),
    rgAluno: document.getElementById("rgAluno").value.trim(),
    susAluno: document.getElementById("susAluno").value.trim(),
    idade: document.getElementById("idade").value,
    responsavel: document.getElementById("responsavel").value.trim(),
    rgResponsavel: document.getElementById("rgResponsavel").value.trim(),
    telefone: document.getElementById("telefone").value.trim(),
    turma: document.getElementById("turma").value,
    posicao: document.getElementById("posicao").value,
    criadoEm: new Date().toISOString()
  };

  if (
    !novoAluno.nome ||
    !novoAluno.rgAluno ||
    !novoAluno.susAluno ||
    !novoAluno.idade ||
    !novoAluno.responsavel ||
    !novoAluno.rgResponsavel ||
    !novoAluno.telefone ||
    !novoAluno.turma ||
    !novoAluno.posicao
  ) {
    alert("Preencha todos os campos!");
    return;
  }

  try {
    if (db) {
      await push(ref(db, "alunos"), {
        ...novoAluno,
        criadoEm: serverTimestamp()
      });
    } else {
      alunos.push({
        id: Date.now().toString(),
        ...novoAluno
      });

      salvarDadosLocais();
      renderizarTudo();
    }

    formAluno.reset();
    alert("Aluno cadastrado com sucesso!");
  } catch (erro) {
    console.error("Erro ao salvar aluno:", erro);
    alert("Erro ao salvar aluno. Confira as regras do Realtime Database e o firebaseConfig.");
  }
}

async function excluirAluno(id) {
  const confirmar = confirm("Deseja realmente excluir este aluno?");
  if (!confirmar) return;

  try {
    if (db) {
      await remove(ref(db, `alunos/${id}`));

      Object.keys(chamadas).forEach(data => {
        if (chamadas[data] && chamadas[data][id]) {
          delete chamadas[data][id];
        }
      });

      await set(ref(db, "chamadas"), chamadas);
    } else {
      alunos = alunos.filter(aluno => aluno.id !== id);

      Object.keys(chamadas).forEach(data => {
        if (chamadas[data] && chamadas[data][id]) {
          delete chamadas[data][id];
        }
      });

      salvarDadosLocais();
      renderizarTudo();
    }
  } catch (erro) {
    console.error("Erro ao excluir aluno:", erro);
    alert("Erro ao excluir aluno.");
  }
}

async function marcarChamada(id, status) {
  const data = dataChamada.value;

  if (!chamadas[data]) {
    chamadas[data] = {};
  }

  const alunoEncontrado = alunos.find(aluno => aluno.id === id);

  if (!alunoEncontrado) {
    alert("Aluno não encontrado.");
    return;
  }

  chamadas[data][id] = {
    nome: alunoEncontrado.nome,
    rgAluno: alunoEncontrado.rgAluno || "",
    susAluno: alunoEncontrado.susAluno || "",
    idade: alunoEncontrado.idade || "",
    responsavel: alunoEncontrado.responsavel || "",
    rgResponsavel: alunoEncontrado.rgResponsavel || "",
    telefone: alunoEncontrado.telefone || "",
    turma: alunoEncontrado.turma,
    posicao: alunoEncontrado.posicao,
    status: status,
    data: data
  };

  salvarDadosLocais();

  if (db) {
    try {
      await set(ref(db, `chamadas/${data}/${id}`), chamadas[data][id]);
    } catch (erro) {
      console.error("Erro ao salvar chamada no Realtime Database:", erro);
      alert("A chamada foi marcada na tela, mas não salvou no Realtime Database.");
    }
  }

  renderizarChamada();
  atualizarResumo();
}

function renderizarAlunos() {
  if (alunos.length === 0) {
    listaAlunos.innerHTML = '<p class="vazio">Nenhum aluno cadastrado ainda.</p>';
    return;
  }

  listaAlunos.innerHTML = alunos.map(aluno => `
    <div class="item-aluno">
      <div class="dados">
        <h3>${aluno.nome}</h3>
        <p>${aluno.idade} anos • ${aluno.turma} • ${aluno.posicao}</p>
        <p>RG do aluno: ${aluno.rgAluno || "Não informado"}</p>
        <p>Cartão SUS: ${aluno.susAluno || "Não informado"}</p>
        <p>Responsável: ${aluno.responsavel} | RG: ${aluno.rgResponsavel || "Não informado"} | Tel: ${aluno.telefone}</p>
      </div>

      <div class="acoes">
        <button class="excluir" onclick="excluirAluno('${aluno.id}')">Excluir</button>
      </div>
    </div>
  `).join("");
}

function renderizarChamada() {
  const data = dataChamada.value;
  const turmaSelecionada = filtroTurma.value;
  const chamadaDoDia = chamadas[data] || {};

  const alunosFiltrados = turmaSelecionada === "Todas"
    ? alunos
    : alunos.filter(aluno => aluno.turma === turmaSelecionada);

  if (alunosFiltrados.length === 0) {
    listaChamada.innerHTML = '<p class="vazio">Nenhum aluno encontrado para essa turma.</p>';
    return;
  }

  listaChamada.innerHTML = `
    <table class="tabela-chamada">
      <thead>
        <tr>
          <th>Nº</th>
          <th>Nome do aluno</th>
          <th>Turma</th>
          <th>Posição</th>
          <th>Status</th>
          <th>Chamada</th>
        </tr>
      </thead>

      <tbody>
        ${alunosFiltrados.map((aluno, index) => {
          const registroChamada = chamadaDoDia[aluno.id];
          const status = pegarStatusChamada(registroChamada) || "nao-marcado";

          let textoStatus = "Não marcado";
          let classeStatus = "status-nao-marcado";

          if (status === "presente") {
            textoStatus = "Presente";
            classeStatus = "status-presente";
          }

          if (status === "falta") {
            textoStatus = "Falta";
            classeStatus = "status-falta";
          }

          return `
            <tr>
              <td class="numero-chamada" data-label="Nº">${index + 1}</td>
              <td data-label="Nome">${aluno.nome}</td>
              <td data-label="Turma">${aluno.turma}</td>
              <td data-label="Posição">${aluno.posicao}</td>
              <td data-label="Status" class="status-aluno ${classeStatus}">${textoStatus}</td>
              <td data-label="Chamada">
                <div class="acoes-chamada">
                  <button class="btn-presente ${status === "presente" ? "ativo" : ""}" onclick="marcarChamada('${aluno.id}', 'presente')">
                    Presente
                  </button>

                  <button class="btn-falta ${status === "falta" ? "ativo" : ""}" onclick="marcarChamada('${aluno.id}', 'falta')">
                    Falta
                  </button>
                </div>
              </td>
            </tr>
          `;
        }).join("")}
      </tbody>
    </table>
  `;
}

async function salvarChamadaAtual() {
  salvarDadosLocais();

  if (db) {
    try {
      const data = dataChamada.value;
      await set(ref(db, `chamadas/${data}`), chamadas[data] || {});
      alert("Chamada salva com sucesso no Realtime Database!");
    } catch (erro) {
      console.error("Erro ao salvar chamada:", erro);
      alert("Erro ao salvar chamada no Realtime Database.");
    }
  } else {
    alert("Chamada salva com sucesso!");
  }
}

function exportarCSV() {
  const data = dataChamada.value;
  const turmaSelecionada = filtroTurma.value;
  const chamadaDoDia = chamadas[data] || {};

  const alunosParaExportar = turmaSelecionada === "Todas"
    ? alunos
    : alunos.filter(aluno => aluno.turma === turmaSelecionada);

  if (alunosParaExportar.length === 0) {
    alert("Não há alunos para exportar.");
    return;
  }

  const cabecalho = [
    "Nº",
    "Data",
    "Nome do aluno",
    "RG do aluno",
    "Cartão SUS",
    "Idade",
    "Turma",
    "Posição",
    "Responsável",
    "RG do responsável",
    "Telefone",
    "Status"
  ];

  const linhas = alunosParaExportar.map((aluno, index) => {
    const registroChamada = chamadaDoDia[aluno.id];
    const status = pegarStatusChamada(registroChamada);
    const statusFormatado = formatarStatusParaExcel(status);

    return [
      index + 1,
      data,
      aluno.nome || "",
      aluno.rgAluno || "",
      aluno.susAluno || "",
      aluno.idade || "",
      aluno.turma || "",
      aluno.posicao || "",
      aluno.responsavel || "",
      aluno.rgResponsavel || "",
      aluno.telefone || "",
      statusFormatado
    ];
  });

  const conteudoCSV = [
    cabecalho,
    ...linhas
  ]
    .map(linha => {
      return linha
        .map(campo => `"${limparTextoCSV(campo)}"`)
        .join(";");
    })
    .join("\n");

  const arquivoCSV = new Blob(["\uFEFF" + conteudoCSV], {
    type: "text/csv;charset=utf-8;"
  });

  const url = URL.createObjectURL(arquivoCSV);
  const link = document.createElement("a");

  const nomeTurma = turmaSelecionada === "Todas" ? "todas_as_turmas" : turmaSelecionada;

  link.href = url;
  link.download = `chamada_show_de_bola_${nomeTurma}_${data}.csv`;

  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  URL.revokeObjectURL(url);
}

function renderizarTudo() {
  renderizarAlunos();
  renderizarChamada();
  atualizarResumo();
}

function iniciarRealtimeDatabase() {
  if (!db) {
    renderizarTudo();
    return;
  }

  onValue(ref(db, "alunos"), (snapshot) => {
    const dados = snapshot.val();

    if (dados) {
      alunos = Object.keys(dados).map(id => ({
        id,
        ...dados[id]
      }));
    } else {
      alunos = [];
    }

    salvarDadosLocais();
    renderizarTudo();
  }, (erro) => {
    console.error("Erro ao carregar alunos do Realtime Database:", erro);
    alert("Erro ao carregar alunos do Realtime Database. Confira suas regras do banco.");
    renderizarTudo();
  });

  onValue(ref(db, "chamadas"), (snapshot) => {
    const dados = snapshot.val();

    if (dados) {
      chamadas = dados;
    } else {
      chamadas = {};
    }

    salvarDadosLocais();
    renderizarTudo();
  }, (erro) => {
    console.error("Erro ao carregar chamadas do Realtime Database:", erro);
  });
}

/* MÁSCARAS AUTOMÁTICAS */

function aplicarMascaraRG(valor) {
  valor = valor.replace(/\D/g, "");

  valor = valor.replace(/^(\d{2})(\d)/, "$1.$2");
  valor = valor.replace(/^(\d{2})\.(\d{3})(\d)/, "$1.$2.$3");
  valor = valor.replace(/\.(\d{3})(\d)/, ".$1-$2");

  return valor.substring(0, 12);
}

function aplicarMascaraSUS(valor) {
  valor = valor.replace(/\D/g, "");

  valor = valor.replace(/^(\d{3})(\d)/, "$1 $2");
  valor = valor.replace(/^(\d{3})\s(\d{4})(\d)/, "$1 $2 $3");
  valor = valor.replace(/^(\d{3})\s(\d{4})\s(\d{4})(\d)/, "$1 $2 $3 $4");

  return valor.substring(0, 18);
}

function aplicarMascaraTelefone(valor) {
  valor = valor.replace(/\D/g, "");

  valor = valor.replace(/^(\d{2})(\d)/, "($1) $2");
  valor = valor.replace(/(\d{5})(\d)/, "$1-$2");

  return valor.substring(0, 15);
}

const rgAlunoInput = document.getElementById("rgAluno");
const susAlunoInput = document.getElementById("susAluno");
const rgResponsavelInput = document.getElementById("rgResponsavel");
const telefoneInput = document.getElementById("telefone");

rgAlunoInput.addEventListener("input", () => {
  rgAlunoInput.value = aplicarMascaraRG(rgAlunoInput.value);
});

susAlunoInput.addEventListener("input", () => {
  susAlunoInput.value = aplicarMascaraSUS(susAlunoInput.value);
});

rgResponsavelInput.addEventListener("input", () => {
  rgResponsavelInput.value = aplicarMascaraRG(rgResponsavelInput.value);
});

telefoneInput.addEventListener("input", () => {
  telefoneInput.value = aplicarMascaraTelefone(telefoneInput.value);
});

formAluno.addEventListener("submit", cadastrarAluno);
dataChamada.addEventListener("change", renderizarTudo);
filtroTurma.addEventListener("change", renderizarChamada);
salvarChamada.addEventListener("click", salvarChamadaAtual);
exportarChamada.addEventListener("click", exportarCSV);

window.mostrarInicio = mostrarInicio;
window.mostrarSecao = mostrarSecao;
window.excluirAluno = excluirAluno;
window.marcarChamada = marcarChamada;

iniciarRealtimeDatabase();
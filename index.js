import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-app.js";
import { getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-auth.js";
import { getDatabase, ref, set, push, update, onValue, get } from "https://www.gstatic.com/firebasejs/11.0.1/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyDQq_HeSe2BTT-ZTecufBbgRRBKhMRWeeA",
  authDomain: "tres-en-raya-39c5b.firebaseapp.com",
  databaseURL: "https://tres-en-raya-39c5b-default-rtdb.firebaseio.com",
  projectId: "tres-en-raya-39c5b",
  storageBucket: "tres-en-raya-39c5b.firebasestorage.app",
  messagingSenderId: "296683390201",
  appId: "1:296683390201:web:b344d807cf709e08bc0e28"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

const message = document.getElementById("message");
const logoutBtn = document.getElementById("logoutBtn");
const startGameBtn = document.getElementById("startGameBtn");
const replayBtn = document.getElementById("replayBtn");
const tablero = document.getElementById("tablero").children;
const gameIdSection = document.getElementById("gameIdSection");
const gameIdText = document.getElementById("gameIdText");
const copyIdBtn = document.getElementById("copyIdBtn");

let currentGameId = null;
let playerSymbol = null;
let gameData = null;

// --- AUTENTICACIÓN ---
document.getElementById("registerForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const email = document.getElementById("registerEmail").value;
    const password = document.getElementById("registerPassword").value;
    await createUserWithEmailAndPassword(auth, email, password);
    message.textContent = "✅ Usuario registrado correctamente.";
  } catch (err) { message.textContent = `❌ ${err.message}`; }
});

document.getElementById("loginForm").addEventListener("submit", async e => {
  e.preventDefault();
  try {
    const email = document.getElementById("loginEmail").value;
    const password = document.getElementById("loginPassword").value;
    await signInWithEmailAndPassword(auth, email, password);
    message.textContent = `✅ Bienvenido ${email}`;
  } catch (err) { message.textContent = `❌ ${err.message}`; }
});

logoutBtn.addEventListener("click", async () => {
  await signOut(auth);
  message.textContent = "👋 Sesión cerrada.";
  startGameBtn.style.display = "none";
  gameIdSection.style.display = "none";
  replayBtn.style.display = "none";
  currentGameId = null;
  playerSymbol = null;
});

onAuthStateChanged(auth, user => { logoutBtn.style.display = user ? "block" : "none"; });

// --- CREAR / UNIR PARTIDA ---
document.getElementById("createGame").addEventListener("click", async () => {
  const user = auth.currentUser;
  if (!user) return message.textContent = "❌ Debes iniciar sesión.";
  const partidaRef = push(ref(db, "partidas"));
  await set(partidaRef, { creador: user.email, jugadorO: null, estado: "esperando", tablero: Array(9).fill(""), turno: "X" });
  currentGameId = partidaRef.key;
  playerSymbol = "X";
  message.textContent = `🎮 Partida creada. Esperando jugador O...`;
  gameIdText.textContent = currentGameId;
  gameIdSection.style.display = "block";
  startGameBtn.style.display = "block";
});

document.getElementById("joinGame").addEventListener("click", async () => {
  const user = auth.currentUser;
  const idPartida = document.getElementById("gameIdInput").value.trim();
  if (!user) return message.textContent = "❌ Inicia sesión para unirte.";
  if (!idPartida) return message.textContent = "❌ Escribe el ID de la partida.";

  const partidaRef = ref(db, "partidas/" + idPartida);
  const snapshot = await get(partidaRef);
  if (!snapshot.exists()) return message.textContent = "❌ No existe esa partida.";
  const data = snapshot.val();
  if (data.jugadorO && data.jugadorO !== user.email) return message.textContent = "❌ Esa partida ya tiene dos jugadores.";

  await update(partidaRef, { jugadorO: user.email, estado: "lista" });
  currentGameId = idPartida;
  playerSymbol = "O";
  message.textContent = `✅ Te uniste a la partida. Esperando turno.`;
  gameIdText.textContent = currentGameId;
  gameIdSection.style.display = "block";
  startGameBtn.style.display = "none";
});

// --- COPIAR ID ---
copyIdBtn.addEventListener("click", async () => {
  await navigator.clipboard.writeText(gameIdText.textContent);
  copyIdBtn.textContent = "✅ Copiado!";
  setTimeout(() => copyIdBtn.textContent = "📋 Copiar ID", 1500);
});

// --- INICIAR PARTIDA ---
startGameBtn.addEventListener("click", async () => {
  if (!currentGameId) return message.textContent = "❌ No hay partida seleccionada.";
  const partidaRef = ref(db, "partidas/" + currentGameId);
  await update(partidaRef, { estado: "en_juego" });
  message.textContent = "🚀 La partida ha comenzado. Turno de X";
  startGameBtn.style.display = "none";
});

// --- ESCUCHAR CAMBIOS ---
onValue(ref(db, "partidas"), snapshot => {
  if (!currentGameId) return;
  const partida = snapshot.val()[currentGameId];
  if (!partida) return;
  gameData = partida;

  Array.from(tablero).forEach((celda,i)=>celda.textContent=partida.tablero[i]);

  if (partida.estado === "en_juego") {
    if (checkWin("X") || checkWin("O") || partida.tablero.every(c => c !== "")) {
      replayBtn.style.display = "block";
    }
    if (checkWin("X")) message.textContent = "🎉 ¡X gana!";
    else if (checkWin("O")) message.textContent = "🎉 ¡O gana!";
    else if (partida.tablero.every(c => c !== "")) message.textContent = "🤝 Empate!";
    else message.textContent = partida.turno===playerSymbol?`Tu turno (${playerSymbol})`:`Turno de ${partida.turno}`;
  }
});

// --- JUGAR ---
Array.from(tablero).forEach((celda,index)=>{
  celda.addEventListener("click",async ()=>{
    if(!currentGameId||!gameData) return;
    if(gameData.estado!=="en_juego") return;
    if(gameData.tablero[index]!=="") return;
    if(gameData.turno!==playerSymbol) return;
    const newTablero=[...gameData.tablero];
    newTablero[index]=playerSymbol;
    const nextTurn=playerSymbol==="X"?"O":"X";
    await update(ref(db,"partidas/"+currentGameId),{tablero:newTablero,turno:nextTurn});
  });
});

// --- FUNCIONES ---
function checkWin(player){
  const combos=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
  return combos.some(c=>c.every(i=>gameData.tablero[i]===player));
}

// --- VOLVER A JUGAR ---
replayBtn.addEventListener("click", async ()=>{
  if(!currentGameId) return;
  await update(ref(db,"partidas/"+currentGameId),{
    tablero:Array(9).fill(""),
    turno:"X",
    estado:"en_juego"
  });
  replayBtn.style.display="none";
});

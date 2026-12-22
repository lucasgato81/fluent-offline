import { LEVELS, MINI_COURSES } from './data/curriculum.js';

const STORAGE_KEY = 'fluent_offline_state_v1';

const defaultState = {
  completedLessons: [],
  currentLessonId: 'fs-u1-l1',
  streak: { count: 0, lastDate: null },
  cards: [],
  notes: []
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    return { ...structuredClone(defaultState), ...JSON.parse(raw) };
  } catch {
    return structuredClone(defaultState);
  }
}

let state = loadState();
let route = 'dashboard';
let selectedLevelId = 'first-steps';
let activeLesson = null;
let lessonStep = 1; // 1 = Conteúdo, 2 = Exercício, 3 = Flashcards
let quizStarted = false;
let quizIndex = 0;
let quizSelected = null;
let quizScore = 0;
let speechRate = 1.0;
let activeSpeakingIdx = -1;
let listeningKey = null;
let recognitionInstance = null;
let lastInterimTranscript = '';
let speechResults = {};
let manualCheckKey = null;
let showCardAnswer = false;
let deferredInstallPrompt = null;
let searchQuery = '';
let activeMiniId = null;

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  updateTopbarMeta();
}

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function bumpStreak() {
  const today = todayISO();
  if (state.streak.lastDate === today) return;
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (state.streak.lastDate === yesterday) {
    state.streak.count += 1;
  } else {
    state.streak.count = 1;
  }
  state.streak.lastDate = today;
  saveState();
}

function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(showToast._t);
  showToast._t = setTimeout(() => el.classList.add('hidden'), 3200);
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Flatten helpers
function getAllLessons() {
  const list = [];
  for (const lvl of LEVELS) {
    for (const unit of lvl.units) {
      for (const lesson of unit.lessons) {
        list.push({ level: lvl, unit, lesson });
      }
    }
  }
  return list;
}

function findLesson(lessonId) {
  return getAllLessons().find((x) => x.lesson.id === lessonId) || getAllLessons()[0];
}

function getDueCards() {
  const now = Date.now();
  return state.cards.filter((c) => !c.nextDue || c.nextDue <= now);
}

let currentUtterance = null;

// Speech Synthesis (works offline with device voices, iOS Safari compatible)
function stopSpeech() {
  if ('speechSynthesis' in window) {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
    }
  }
  currentUtterance = null;
  activeSpeakingIdx = -1;
}

function speakText(text, rate = speechRate, onEnd) {
  if (!('speechSynthesis' in window)) {
    showToast('Síntese de voz não suportada neste navegador.');
    return;
  }

  const synth = window.speechSynthesis;
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = 'en-US';
  utter.rate = rate;
  utter.pitch = 1;
  utter.volume = 1;

  const voices = synth.getVoices();
  const enVoices = voices.filter((v) => /^en([-_]|$)/i.test(v.lang));
  const preferredVoice =
    enVoices.find((v) => /en[-_]US/i.test(v.lang) && v.localService) ||
    enVoices.find((v) => /en[-_]US/i.test(v.lang)) ||
    enVoices[0];
  if (preferredVoice) utter.voice = preferredVoice;

  currentUtterance = utter;
  utter.onend = () => {
    currentUtterance = null;
    if (onEnd) onEnd();
  };
  utter.onerror = () => {
    currentUtterance = null;
    activeSpeakingIdx = -1;
  };

  if (synth.speaking || synth.pending) {
    synth.cancel();
    setTimeout(() => synth.speak(utter), 60);
  } else {
    synth.speak(utter);
  }
}

function playAllSentences(sentences) {
  if (!sentences || !sentences.length) return;
  let idx = 0;
  function next() {
    if (idx >= sentences.length) {
      activeSpeakingIdx = -1;
      render();
      return;
    }
    activeSpeakingIdx = idx;
    speakText(sentences[idx].en, speechRate, () => {
      idx += 1;
      next();
    });
    render();
  }
  next();
}

function normalizeWords(text) {
  const contractions = {
    "i'm": 'i am',
    "you're": 'you are',
    "he's": 'he is',
    "she's": 'she is',
    "it's": 'it is',
    "we're": 'we are',
    "they're": 'they are',
    "that's": 'that is',
    "how's": 'how is',
    "don't": 'do not',
    "doesn't": 'does not',
    "isn't": 'is not',
    "aren't": 'are not',
    "i'd": 'i would',
    "i've": 'i have',
    "i'll": 'i will',
    "let's": 'let us'
  };
  let cleaned = String(text || '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[.,!?;:"()\-]/g, ' ');
  for (const [shortForm, fullForm] of Object.entries(contractions)) {
    cleaned = cleaned.replace(new RegExp(`\\b${shortForm}\\b`, 'g'), fullForm);
  }
  return cleaned.trim().split(/\s+/).filter(Boolean);
}

function evaluatePronunciation(expected, spoken) {
  const expectedDisplayWords = String(expected || '').trim().split(/\s+/);
  const expNorm = normalizeWords(expected);
  const spkNorm = normalizeWords(spoken);
  const spkSet = new Set(spkNorm);

  let matches = 0;
  for (const w of expNorm) {
    if (spkSet.has(w)) matches += 1;
  }
  const score = expNorm.length ? Math.round((matches / expNorm.length) * 100) : 0;

  const wordHtml = expectedDisplayWords
    .map((rawWord) => {
      const parts = normalizeWords(rawWord);
      const ok = parts.length > 0 && parts.every((p) => spkSet.has(p));
      return `<span class="${ok ? 'word-ok' : 'word-miss'}">${escapeHtml(rawWord)}</span>`;
    })
    .join(' ');

  let statusClass = 'bad';
  let message = '✗ Tente novamente — ouça a frase e repita com calma.';
  if (score >= 85) {
    statusClass = 'ok';
    message = '✓ Excelente! Você falou corretamente!';
  } else if (score >= 55) {
    statusClass = 'warn';
    message = '⚠ Quase lá! Confira as palavras destacadas abaixo.';
  }

  return { transcript: spoken, score, statusClass, message, wordHtml };
}

function stopRecognition() {
  if (recognitionInstance) {
    recognitionInstance.onresult = null;
    recognitionInstance.onerror = null;
    recognitionInstance.onend = null;
    try {
      recognitionInstance.abort();
    } catch {
      // ignore
    }
    recognitionInstance = null;
  }
  listeningKey = null;
}

function startPronunciationCheck(key, expectedText) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    manualCheckKey = key;
    showToast('Use o microfone (Ditado) do teclado abaixo para falar a frase.');
    render();
    return;
  }

  if (listeningKey === key) {
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch {
        stopRecognition();
        render();
      }
    } else {
      listeningKey = null;
      render();
    }
    return;
  }

  stopSpeech();
  stopRecognition();
  lastInterimTranscript = '';

  const rec = new SpeechRec();
  rec.lang = 'en-US';
  rec.interimResults = true;
  rec.maxAlternatives = 1;
  recognitionInstance = rec;
  listeningKey = key;

  rec.onresult = (event) => {
    let transcript = '';
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      transcript += (event.results[i][0]?.transcript || '') + ' ';
      if (event.results[i].isFinal) isFinal = true;
    }
    transcript = transcript.trim();
    if (transcript) lastInterimTranscript = transcript;

    if (isFinal && transcript) {
      speechResults[key] = evaluatePronunciation(expectedText, transcript);
      manualCheckKey = null;
      lastInterimTranscript = '';
      listeningKey = null;
      recognitionInstance = null;
      render();
    }
  };

  rec.onerror = (event) => {
    if (lastInterimTranscript) {
      speechResults[key] = evaluatePronunciation(expectedText, lastInterimTranscript);
      lastInterimTranscript = '';
      listeningKey = null;
      recognitionInstance = null;
      render();
      return;
    }
    listeningKey = null;
    recognitionInstance = null;
    const err = event.error || 'desconhecido';
    if (err === 'not-allowed') {
      showToast('Permissão do microfone negada. Libere o microfone no navegador.');
    } else if (err === 'service-not-allowed' || err === 'aborted') {
      manualCheckKey = key;
      showToast('Navegador bloqueou o mic direto. Use o Ditado do teclado abaixo (Win+H no PC ou 🎤 no celular)!');
    } else if (err === 'audio-capture') {
      manualCheckKey = key;
      showToast('Microfone indisponível. Use o campo de Ditado abaixo.');
    } else if (err === 'network') {
      manualCheckKey = key;
      showToast('Sem conexão para voz direta. Use o Ditado do teclado abaixo.');
    } else if (err === 'no-speech') {
      showToast('Não ouvi sua voz. Toque no microfone e fale próximo ao aparelho.');
    } else {
      manualCheckKey = key;
      showToast(`Erro (${err}). Use o campo de Ditado abaixo.`);
    }
    render();
  };

  rec.onend = () => {
    if (listeningKey === key) {
      if (lastInterimTranscript) {
        speechResults[key] = evaluatePronunciation(expectedText, lastInterimTranscript);
        manualCheckKey = null;
      }
      lastInterimTranscript = '';
      listeningKey = null;
      recognitionInstance = null;
      render();
    }
  };

  try {
    rec.start();
    render();
  } catch {
    listeningKey = null;
    recognitionInstance = null;
    manualCheckKey = key;
    showToast('Use o Ditado do teclado abaixo para testar sua fala.');
    render();
  }
}

function renderSpeechFeedback(key, expectedText) {
  const res = speechResults[key];
  const showManual = manualCheckKey === key;
  return `
    ${
      showManual
        ? `<form class="manual-speech-form" data-manual-key="${key}" data-manual-text="${escapeHtml(expectedText)}" style="margin-top:8px;display:flex;gap:6px;">
            <input class="input-field" name="spoken" placeholder="Use 🎤 Ditado do teclado (ou Win+H) e fale..." style="padding:7px 10px;font-size:13px;" required />
            <button class="btn-secondary" type="submit" style="padding:7px 12px;font-size:12px;">Verificar</button>
          </form>`
        : ''
    }
    ${
      res
        ? `<div class="speech-feedback ${res.statusClass}">
            <div><strong>${res.message}</strong> (${res.score}%)</div>
            <div style="margin-top:4px;">Você disse: <em>"${escapeHtml(res.transcript)}"</em></div>
            <div style="margin-top:4px;">Comparação: ${res.wordHtml}</div>
          </div>`
        : ''
    }
  `;
}

// SM-2 Spaced Repetition
function reviewCard(cardId, quality) {
  // quality: 0=Again, 3=Hard, 4=Good, 5=Easy
  const card = state.cards.find((c) => c.id === cardId);
  if (!card) return;
  if (quality < 3) {
    card.repetitions = 0;
    card.interval = 0;
    card.nextDue = Date.now() + 60 * 1000; // 1 min
  } else {
    if (card.repetitions === 0) card.interval = 1;
    else if (card.repetitions === 1) card.interval = 6;
    else card.interval = Math.round(card.interval * (card.ease || 2.5));

    if (quality === 3) card.interval = Math.max(1, Math.round(card.interval * 0.8));
    if (quality === 5) card.interval = Math.round(card.interval * 1.3);

    card.repetitions += 1;
    card.ease = Math.max(1.3, (card.ease || 2.5) + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02)));
    card.nextDue = Date.now() + card.interval * 86400000;
  }
  bumpStreak();
  saveState();
  showCardAnswer = false;
  render();
}

function addLessonDeckToSRS(lesson) {
  let added = 0;
  for (const s of lesson.sentences) {
    const exists = state.cards.some((c) => c.en.toLowerCase() === s.en.toLowerCase());
    if (!exists) {
      state.cards.push({
        id: `${lesson.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        en: s.en,
        pt: s.pt,
        note: s.note || lesson.title,
        interval: 0,
        repetitions: 0,
        ease: 2.5,
        nextDue: Date.now()
      });
      added += 1;
    }
  }
  saveState();
  if (added > 0) {
    showToast(`${added} flashcards adicionados à sua fila de memorização!`);
  } else {
    showToast('Os cards desta aula já estão na sua fila de memorização.');
  }
}

function openLesson(lessonId) {
  stopSpeech();
  activeLesson = findLesson(lessonId);
  state.currentLessonId = activeLesson.lesson.id;
  saveState();
  lessonStep = 1;
  quizStarted = false;
  quizIndex = 0;
  quizSelected = null;
  quizScore = 0;
  route = 'lesson';
  render();
}

function completeActiveLesson() {
  if (!activeLesson) return;
  const id = activeLesson.lesson.id;
  if (!state.completedLessons.includes(id)) {
    state.completedLessons.push(id);
  }
  const all = getAllLessons();
  const idx = all.findIndex((x) => x.lesson.id === id);
  if (idx >= 0 && idx + 1 < all.length) {
    state.currentLessonId = all[idx + 1].lesson.id;
  }
  bumpStreak();
  saveState();
  stopSpeech();
  route = 'syllabus';
  selectedLevelId = activeLesson.level.id;
  showToast('Aula concluída! Progresso salvo offline.');
  render();
}

function updateTopbarMeta() {
  const due = getDueCards().length;
  const dueBadge = document.getElementById('dueBadge');
  if (due > 0) {
    dueBadge.textContent = due;
    dueBadge.classList.remove('hidden');
  } else {
    dueBadge.classList.add('hidden');
  }
  document.getElementById('streakPill').textContent = `🔥 ${state.streak.count}d`;

  const netPill = document.getElementById('networkPill');
  if (navigator.onLine) {
    netPill.textContent = '● Online';
    netPill.classList.remove('offline');
  } else {
    netPill.textContent = '● Modo Offline';
    netPill.classList.add('offline');
  }

  document.querySelectorAll('.nav-tab').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === route);
  });
}

// Views
function renderDashboard() {
  const all = getAllLessons();
  const total = all.length;
  const doneCount = state.completedLessons.length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;
  const current = findLesson(state.currentLessonId);

  const searchResults = searchQuery.trim()
    ? all.filter(({ lesson, unit, level }) => {
        const q = searchQuery.toLowerCase();
        return (
          lesson.title.toLowerCase().includes(q) ||
          lesson.type.toLowerCase().includes(q) ||
          unit.title.toLowerCase().includes(q) ||
          level.title.toLowerCase().includes(q)
        );
      })
    : [];

  return `
    <section class="hero-card">
      <div>
        <div class="hero-kicker">Sua Jornada de Inglês Offline</div>
        <h1 class="hero-title">${pct}% do curso concluído</h1>
        <p class="hero-sub">
          Próxima aula: <strong>${escapeHtml(current.level.title)} • ${escapeHtml(current.lesson.title)}</strong>
        </p>
        <div class="progress-wrap"><div class="progress-fill" style="width:${pct}%"></div></div>
        <div class="progress-meta">
          <span>${doneCount} de ${total} aulas concluídas</span>
          <span>${getDueCards().length} cards para revisar hoje</span>
        </div>
        <button class="btn-primary" id="btnContinueHero">▶ Continuar Jornada</button>
      </div>
      <div class="hero-stats">
        <div class="stat-box">
          <strong>${doneCount}</strong>
          <span>Aulas concluídas</span>
        </div>
        <div class="stat-box">
          <strong>${state.cards.length}</strong>
          <span>Flashcards no SRS</span>
        </div>
        <div class="stat-box">
          <strong>${state.notes.length}</strong>
          <span>Anotações pessoais</span>
        </div>
        <div class="stat-box">
          <strong>100%</strong>
          <span>Pronto para Offline</span>
        </div>
      </div>
    </section>

    <div class="search-bar">
      <input id="searchInput" class="search-input" type="search" value="${escapeHtml(searchQuery)}"
        placeholder="Buscar aulas por tema, gramática, pronúncia ou nível (funciona offline)..." />
    </div>

    ${
      searchQuery.trim()
        ? `<div class="card">
            <h3 style="margin-bottom:12px;">Resultados da busca (${searchResults.length})</h3>
            ${
              searchResults.length === 0
                ? '<p style="color:var(--text-muted)">Nenhuma aula encontrada para esse termo.</p>'
                : searchResults
                    .map(
                      ({ level, lesson }) => `
                  <div class="lesson-row">
                    <div>
                      <span class="badge-type">${escapeHtml(level.code)} • ${escapeHtml(lesson.badge)}</span>
                      <div><strong>${escapeHtml(lesson.title)}</strong></div>
                    </div>
                    <button class="btn-secondary" data-open-lesson="${lesson.id}">Abrir aula</button>
                  </div>
                `
                    )
                    .join('')
            }
          </div>`
        : ''
    }

    <div class="section-head">
      <h2>Trilha Principal por Nível</h2>
    </div>
    <div class="levels-grid">
      ${LEVELS.map((lvl) => {
        const lvlLessons = lvl.units.flatMap((u) => u.lessons);
        const lvlDone = lvlLessons.filter((l) => state.completedLessons.includes(l.id)).length;
        const lvlPct = lvlLessons.length ? Math.round((lvlDone / lvlLessons.length) * 100) : 0;
        return `
          <article class="level-card">
            <div>
              <div class="level-top">
                <span class="level-code" style="background:${lvl.color}">${escapeHtml(lvl.code)}</span>
                <span style="font-size:13px;font-weight:700;color:var(--text-muted)">${lvlDone}/${lvlLessons.length} aulas</span>
              </div>
              <h3>${escapeHtml(lvl.title)}</h3>
              <p>${escapeHtml(lvl.subtitle)}</p>
            </div>
            <div>
              <div class="chips" style="margin-bottom:12px;">
                ${lvl.skills.map((s) => `<span class="chip">${escapeHtml(s)}</span>`).join('')}
              </div>
              <div class="progress-wrap" style="background:#ede9fe;height:8px;margin-bottom:12px;">
                <div class="progress-fill" style="width:${lvlPct}%"></div>
              </div>
              <button class="btn-secondary" style="width:100%;justify-content:center;" data-open-level="${lvl.id}">
                ${lvlDone > 0 ? 'Continuar módulo' : 'Explorar módulo'}
              </button>
            </div>
          </article>
        `;
      }).join('')}
    </div>

    <div class="section-head">
      <h2>Mini-Cursos Complementares (Acesso Rápido)</h2>
    </div>
    <div class="mini-grid">
      ${MINI_COURSES.map(
        (m) => `
        <article class="mini-card" data-open-mini="${m.id}">
          <span class="mini-tag" style="background:${m.color}">${escapeHtml(m.tag)}</span>
          <h3 style="font-size:16px;margin-bottom:6px;">${escapeHtml(m.title)}</h3>
          <p style="font-size:13px;color:var(--text-muted);">${m.phrases.length} frases essenciais com áudio</p>
        </article>
      `
      ).join('')}
    </div>

    ${renderMiniModal()}
  `;
}

function renderMiniModal() {
  if (!activeMiniId) return '';
  const m = MINI_COURSES.find((x) => x.id === activeMiniId);
  if (!m) return '';
  return `
    <div class="card" style="margin-top:20px;border:2px solid ${m.color};">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div>
          <span class="mini-tag" style="background:${m.color}">${escapeHtml(m.tag)}</span>
          <h3>${escapeHtml(m.title)}</h3>
        </div>
        <button class="btn-secondary" id="closeMiniBtn">Fechar</button>
      </div>
      ${m.phrases
        .map((p, idx) => {
          const key = `mini-${m.id}-${idx}`;
          const isListening = listeningKey === key;
          return `
        <div class="sentence-item">
          <div style="flex:1;">
            <strong>${escapeHtml(p.en)}</strong>
            <div style="font-size:13px;color:var(--text-muted);">${escapeHtml(p.pt)}</div>
            ${renderSpeechFeedback(key, p.en)}
          </div>
          <div class="sentence-actions">
            <button class="btn-play-line" data-speak="${escapeHtml(p.en)}" title="Ouvir pronúncia">▶</button>
            <button class="btn-mic-line ${isListening ? 'listening' : ''}" data-mic-key="${key}" data-mic-text="${escapeHtml(p.en)}" title="Falar e verificar pronúncia">${isListening ? '⏹' : '🎤'}</button>
            <button class="btn-play-line" data-manual-toggle="${key}" title="Usar ditado do teclado (Win+H / 🎤)">⌨️</button>
          </div>
        </div>
      `;
        })
        .join('')}
    </div>
  `;
}

function renderSyllabus() {
  const lvl = LEVELS.find((l) => l.id === selectedLevelId) || LEVELS[0];
  return `
    <div class="syllabus-header">
      <div>
        <div style="font-size:12px;text-transform:uppercase;color:#ddd6fe;font-weight:700;">Módulo ${escapeHtml(lvl.code)}</div>
        <h1 style="font-size:24px;">${escapeHtml(lvl.title)}</h1>
        <p style="color:rgba(255,255,255,0.85);font-size:14px;">${escapeHtml(lvl.subtitle)}</p>
      </div>
      <button class="btn-outline-light" id="backToDash">← Voltar ao Início</button>
    </div>

    ${lvl.units
      .map(
        (u) => `
      <section class="unit-accordion">
        <div class="unit-trigger">
          <div>
            <h3>Unidade ${u.number}: ${escapeHtml(u.title)}</h3>
            <p>${escapeHtml(u.description)}</p>
          </div>
          <span class="chip">${u.lessons.length} aulas</span>
        </div>
        <div class="lesson-list">
          ${u.lessons
            .map((l, idx) => {
              const isDone = state.completedLessons.includes(l.id);
              const isCurrent = state.currentLessonId === l.id;
              return `
                <div class="lesson-row ${isDone ? 'done' : ''} ${isCurrent ? 'current' : ''}">
                  <div class="lesson-info">
                    <div class="lesson-status-icon">${isDone ? '✓' : idx + 1}</div>
                    <div>
                      <div>
                        <span class="badge-type">${escapeHtml(l.type)}</span>
                        ${isCurrent ? '<span class="badge-current">Aula atual</span>' : ''}
                      </div>
                      <div style="font-weight:700;font-size:15px;">${escapeHtml(l.title)}</div>
                      <div style="font-size:12px;color:var(--text-muted);">⏱ ${escapeHtml(l.duration)} • ${l.sentences.length} frases • ${l.quiz.length} questões</div>
                    </div>
                  </div>
                  <button class="${isCurrent ? 'btn-primary' : 'btn-secondary'}" data-open-lesson="${l.id}">
                    ${isCurrent ? 'Iniciar aula' : isDone ? 'Revisar' : 'Abrir'}
                  </button>
                </div>
              `;
            })
            .join('')}
        </div>
      </section>
    `
      )
      .join('')}
  `;
}

function renderLessonPlayer() {
  if (!activeLesson) activeLesson = findLesson(state.currentLessonId);
  const { level, lesson } = activeLesson;

  let bodyHtml = '';
  if (lessonStep === 1) {
    bodyHtml = `
      <div class="player-split">
        <div class="audio-stage">
          <span class="badge-type" style="color:#fbcfe8;">${escapeHtml(lesson.type)}</span>
          <h2 style="font-size:22px;margin:6px 0 12px;">${escapeHtml(lesson.title)}</h2>
          <p style="color:rgba(255,255,255,0.9);font-size:15px;line-height:1.6;">${escapeHtml(lesson.explanation)}</p>

          <div class="audio-controls">
            <button class="btn-primary" id="btnPlayAll">▶ Ouvir todas as frases</button>
            <button class="btn-outline-light" id="btnStopAudio">⏹ Parar</button>
            <button class="btn-outline-light" id="btnToggleSpeed">Velocidade: ${speechRate === 1.0 ? '1.0x Normal' : '0.75x Lento'}</button>
          </div>

          <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.16);">
            <strong style="font-size:13px;color:#ddd6fe;">Objetivos da aula:</strong>
            <ul style="margin:8px 0 0 18px;font-size:14px;color:rgba(255,255,255,0.88);">
              ${lesson.objectives.map((o) => `<li style="margin-bottom:4px;">${escapeHtml(o)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div class="player-panel">
          <h3 style="margin-bottom:12px;">Descrição &amp; Frases-Chave</h3>
          <p style="font-size:13px;color:var(--text-muted);margin-bottom:14px;">Clique no ▶ para ouvir ou no 🎤 para falar e testar sua pronúncia.</p>
          ${lesson.sentences
            .map((s, i) => {
              const key = `lesson-${lesson.id}-${i}`;
              const isListening = listeningKey === key;
              return `
            <div class="sentence-item ${activeSpeakingIdx === i ? 'speaking' : ''}">
              <div style="flex:1;">
                <div style="font-weight:700;font-size:15px;">${i + 1}. ${escapeHtml(s.en)}</div>
                <div style="font-size:13px;color:var(--text-muted);margin-top:2px;">${escapeHtml(s.pt)}</div>
                ${s.note ? `<div style="font-size:12px;color:var(--accent-violet);margin-top:4px;">💡 ${escapeHtml(s.note)}</div>` : ''}
                ${isListening ? '<div style="font-size:12px;color:var(--accent-pink);font-weight:700;margin-top:6px;">🎙 Ouvindo... fale a frase em inglês agora!</div>' : ''}
                ${renderSpeechFeedback(key, s.en)}
              </div>
              <div class="sentence-actions">
                <button class="btn-play-line" data-speak-idx="${i}" title="Ouvir frase">▶</button>
                <button class="btn-mic-line ${isListening ? 'listening' : ''}" data-mic-key="${key}" data-mic-text="${escapeHtml(s.en)}" title="Falar e verificar pronúncia">${isListening ? '⏹' : '🎤'}</button>
                <button class="btn-play-line" data-manual-toggle="${key}" title="Usar ditado do teclado (Win+H / 🎤)">⌨️</button>
              </div>
            </div>
          `;
            })
            .join('')}
        </div>
      </div>
    `;
  } else if (lessonStep === 2) {
    const questions = lesson.quiz;
    if (!quizStarted) {
      bodyHtml = `
        <div class="player-panel" style="max-width:620px;margin:20px auto;text-align:center;padding:36px 24px;">
          <span class="badge-type">Practice Time</span>
          <h2 style="font-size:26px;margin:8px 0;">Hora de Praticar!</h2>
          <p style="color:var(--text-muted);margin-bottom:18px;">${questions.length} questões interativas sobre o conteúdo desta aula.</p>
          <div class="chips" style="justify-content:center;margin-bottom:22px;">
            ${[...new Set(questions.flatMap((q) => q.skills || []))].map((sk) => `<span class="chip">${escapeHtml(sk)}</span>`).join('')}
          </div>
          <button class="btn-primary" id="btnStartQuiz">Iniciar Exercício</button>
        </div>
      `;
    } else if (quizIndex >= questions.length) {
      bodyHtml = `
        <div class="player-panel" style="max-width:620px;margin:20px auto;text-align:center;padding:36px 24px;">
          <div style="font-size:42px;">🎉</div>
          <h2 style="font-size:24px;margin:8px 0;">Exercício Concluído!</h2>
          <p style="font-size:16px;color:var(--text-muted);margin-bottom:20px;">
            Você acertou <strong>${quizScore} de ${questions.length}</strong> questões.
          </p>
          <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">
            <button class="btn-secondary" id="btnRetryQuiz">Refazer exercício</button>
            <button class="btn-primary" id="btnGoStep3">Ir para Flashcards →</button>
          </div>
        </div>
      `;
    } else {
      const q = questions[quizIndex];
      const pct = Math.round(((quizIndex + 1) / questions.length) * 100);
      bodyHtml = `
        <div class="player-panel">
          <div class="progress-wrap" style="background:#ede9fe;height:8px;margin-bottom:14px;">
            <div class="progress-fill" style="width:${pct}%"></div>
          </div>
          <div style="font-size:13px;font-weight:700;color:var(--accent-violet);margin-bottom:16px;">
            Questão ${String(quizIndex + 1).padStart(2, '0')} de ${String(questions.length).padStart(2, '0')}
          </div>
          <div class="quiz-grid">
            <div>
              <h3 style="font-size:20px;margin-bottom:10px;">${escapeHtml(q.prompt)}</h3>
              <p style="font-size:14px;color:var(--text-muted);">${escapeHtml(q.context || '')}</p>
            </div>
            <div>
              ${q.options
                .map((opt, idx) => {
                  let cls = '';
                  if (quizSelected !== null) {
                    if (idx === q.correctIndex) cls = 'correct';
                    else if (idx === quizSelected) cls = 'wrong';
                  }
                  const letter = ['A', 'B', 'C', 'D'][idx];
                  return `
                    <button class="quiz-option ${cls}" data-quiz-opt="${idx}" ${quizSelected !== null ? 'disabled' : ''}>
                      <span class="chip">${letter}</span>
                      <span>${escapeHtml(opt)}</span>
                    </button>
                  `;
                })
                .join('')}
              ${
                quizSelected !== null
                  ? `<div style="margin-top:12px;padding:12px;border-radius:10px;background:#f5f3ff;font-size:14px;">
                      <strong>${quizSelected === q.correctIndex ? '✓ Correto!' : '✗ Quase lá:'}</strong> ${escapeHtml(q.explanation)}
                      <div style="margin-top:10px;">
                        <button class="btn-primary" id="btnNextQuestion">${quizIndex + 1 < questions.length ? 'Próxima Questão →' : 'Ver Resultado'}</button>
                      </div>
                    </div>`
                  : ''
              }
            </div>
          </div>
        </div>
      `;
    }
  } else {
    bodyHtml = `
      <div class="player-panel" style="max-width:620px;margin:20px auto;text-align:center;padding:36px 24px;">
        <span class="badge-type">Vocab Rocket • Repetição Espaçada</span>
        <h2 style="font-size:25px;margin:10px 0;">Salve as frases na sua memória!</h2>
        <p style="color:var(--text-muted);margin-bottom:22px;">
          Adicione as ${lesson.sentences.length} frases desta aula ao seu baralho de repetição espaçada (SRS) para revisar offline nos próximos dias.
        </p>
        <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
          <button class="btn-secondary" id="btnAddDeck">+ Adicionar deck desta aula</button>
          <button class="btn-primary" id="btnFinishLesson">✓ Concluir Aula</button>
        </div>
      </div>
    `;
  }

  return `
    <div class="player-shell">
      <header class="player-header">
        <span class="chip" style="background:rgba(255,255,255,0.16);color:#fff;">${escapeHtml(level.code)} • ${escapeHtml(level.title)}</span>
        <strong style="font-size:15px;">${escapeHtml(lesson.title)}</strong>
        <button class="btn-outline-light" id="btnExitLesson">Encerrar Aula ✕</button>
      </header>

      <div class="player-body">${bodyHtml}</div>

      <footer class="player-footer">
        <button class="btn-outline-light" id="btnPrevStep" ${lessonStep === 1 ? 'disabled style="opacity:0.4;cursor:not-allowed;"' : ''}>← Atividade Anterior</button>
        <div class="stepper">
          <button class="step-pill ${lessonStep === 1 ? 'active' : ''}" data-step="1">1. Conteúdo</button>
          <button class="step-pill ${lessonStep === 2 ? 'active' : ''}" data-step="2">2. Exercício</button>
          <button class="step-pill ${lessonStep === 3 ? 'active' : ''}" data-step="3">3. Flashcards</button>
        </div>
        ${
          lessonStep < 3
            ? '<button class="btn-primary" id="btnNextStep">Próxima Atividade →</button>'
            : '<button class="btn-primary" id="btnFinishLessonFooter">Concluir Aula ✓</button>'
        }
      </footer>
    </div>
  `;
}

function renderFlashcards() {
  const due = getDueCards();
  const current = due[0];

  return `
    <div class="section-head">
      <h2>Memorização (Repetição Espaçada)</h2>
      <span class="chip">${due.length} pendentes hoje • ${state.cards.length} total</span>
    </div>

    ${
      current
        ? `
      <div class="flashcard-box">
        <span class="badge-type">Clique para ouvir e tentar lembrar</span>
        <div class="flashcard-front">${escapeHtml(current.en)}</div>
        <button class="btn-secondary" data-speak="${escapeHtml(current.en)}">🔊 Ouvir pronúncia</button>
        ${
          showCardAnswer
            ? `
          <div class="flashcard-back">
            <strong>${escapeHtml(current.pt)}</strong>
            ${current.note ? `<div style="font-size:13px;margin-top:6px;color:var(--accent-violet);">${escapeHtml(current.note)}</div>` : ''}
          </div>
          <div class="srs-buttons">
            <button class="srs-btn srs-again" data-srs="0" data-card="${current.id}">Errei (1m)</button>
            <button class="srs-btn srs-hard" data-srs="3" data-card="${current.id}">Difícil</button>
            <button class="srs-btn srs-good" data-srs="4" data-card="${current.id}">Bom</button>
            <button class="srs-btn srs-easy" data-srs="5" data-card="${current.id}">Fácil</button>
          </div>
        `
            : `
          <div style="margin-top:22px;">
            <button class="btn-primary" id="btnRevealCard">Mostrar Resposta</button>
          </div>
        `
        }
      </div>
    `
        : `
      <div class="flashcard-box">
        <div style="font-size:40px;">✅</div>
        <h3 style="margin:8px 0;">Tudo revisado por hoje!</h3>
        <p style="color:var(--text-muted);margin-bottom:16px;">
          Conclua aulas para adicionar novos decks ou crie seus próprios flashcards abaixo.
        </p>
      </div>
    `
    }

    <div class="card" style="margin-top:24px;">
      <h3 style="margin-bottom:12px;">Criar Flashcard Personalizado</h3>
      <form id="customCardForm">
        <div class="form-row">
          <input class="input-field" name="en" placeholder="Frase ou palavra em inglês..." required />
          <input class="input-field" name="pt" placeholder="Tradução ou significado..." required />
        </div>
        <button class="btn-secondary" type="submit">+ Adicionar ao Baralho</button>
      </form>
    </div>
  `;
}

function renderNotebook() {
  return `
    <div class="section-head">
      <h2>Caderno Pessoal &amp; Backup Offline</h2>
    </div>

    <div class="card">
      <h3 style="margin-bottom:10px;">Adicionar Anotação ou Frase Própria</h3>
      <form id="noteForm">
        <div class="form-row">
          <input class="input-field" name="en" placeholder="Frase em inglês que você aprendeu..." required />
          <input class="input-field" name="pt" placeholder="Tradução / contexto..." required />
        </div>
        <button class="btn-primary" type="submit">Salvar Anotação</button>
      </form>
    </div>

    <div class="card">
      <h3 style="margin-bottom:12px;">Suas Anotações (${state.notes.length})</h3>
      ${
        state.notes.length === 0
          ? '<p style="color:var(--text-muted);font-size:14px;">Nenhuma anotação ainda. Use o formulário acima para registrar frases das suas aulas ou leituras.</p>'
          : state.notes
              .map(
                (n) => `
          <div class="sentence-item">
            <div>
              <strong>${escapeHtml(n.en)}</strong>
              <div style="font-size:13px;color:var(--text-muted);">${escapeHtml(n.pt)}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button class="btn-play-line" data-speak="${escapeHtml(n.en)}" title="Ouvir">▶</button>
              <button class="btn-play-line" data-del-note="${n.id}" title="Excluir" style="background:#fee2e2;color:#991b1b;">✕</button>
            </div>
          </div>
        `
              )
              .join('')
      }
    </div>

    <div class="card">
      <h3 style="margin-bottom:8px;">Transferir Progresso entre PC e Celular (Backup JSON)</h3>
      <p style="font-size:14px;color:var(--text-muted);margin-bottom:14px;">
        Seus dados ficam salvos localmente no navegador. Exporte um arquivo de backup para guardar ou importar em outro dispositivo.
      </p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
        <button class="btn-secondary" id="btnExport">⬇ Exportar Progresso (.json)</button>
        <label class="btn-secondary" style="cursor:pointer;">
          ⬆ Importar Backup (.json)
          <input type="file" id="importInput" accept="application/json" class="hidden" />
        </label>
      </div>
    </div>

    <div class="card">
      <h3 style="margin-bottom:8px;">Como usar sem internet no PC e no Celular</h3>
      <ul style="margin-left:18px;font-size:14px;color:var(--text-muted);line-height:1.8;">
        <li><strong>No Computador (Chrome / Edge):</strong> Abra o app e clique no ícone de instalar na barra de endereço (ou no botão <em>Instalar App</em> no topo). Ele abre como aplicativo próprio e funciona offline.</li>
        <li><strong>No Android (Chrome):</strong> Toque no menu ⋮ → <em>Adicionar à tela inicial</em> / <em>Instalar aplicativo</em>.</li>
        <li><strong>No iPhone/iPad (Safari):</strong> Toque em <em>Compartilhar</em> → <em>Adicionar à Tela de Início</em>.</li>
      </ul>
    </div>
  `;
}

// Main Render & Event Binding
function render() {
  const topbar = document.getElementById('topbar');
  const app = document.getElementById('app');

  if (route === 'lesson') {
    topbar.classList.add('hidden');
    app.className = '';
    app.innerHTML = renderLessonPlayer();
  } else {
    topbar.classList.remove('hidden');
    app.className = 'app-container';
    if (route === 'dashboard') app.innerHTML = renderDashboard();
    else if (route === 'syllabus') app.innerHTML = renderSyllabus();
    else if (route === 'flashcards') app.innerHTML = renderFlashcards();
    else if (route === 'notebook') app.innerHTML = renderNotebook();
  }

  updateTopbarMeta();
  bindEvents();
}

function bindEvents() {
  const searchInput = document.getElementById('searchInput');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      searchQuery = e.target.value;
      render();
      const restored = document.getElementById('searchInput');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(searchQuery.length, searchQuery.length);
      }
    });
  }

  document.getElementById('btnContinueHero')?.addEventListener('click', () => {
    openLesson(state.currentLessonId);
  });

  document.querySelectorAll('[data-open-level]').forEach((btn) => {
    btn.addEventListener('click', () => {
      selectedLevelId = btn.dataset.openLevel;
      route = 'syllabus';
      render();
    });
  });

  document.querySelectorAll('[data-open-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => openLesson(btn.dataset.openLesson));
  });

  document.querySelectorAll('[data-open-mini]').forEach((card) => {
    card.addEventListener('click', () => {
      activeMiniId = card.dataset.openMini;
      render();
    });
  });

  document.getElementById('closeMiniBtn')?.addEventListener('click', () => {
    activeMiniId = null;
    render();
  });

  document.getElementById('backToDash')?.addEventListener('click', () => {
    route = 'dashboard';
    render();
  });

  // Lesson Player controls
  document.getElementById('btnExitLesson')?.addEventListener('click', () => {
    stopSpeech();
    route = 'syllabus';
    selectedLevelId = activeLesson.level.id;
    render();
  });

  document.getElementById('btnPrevStep')?.addEventListener('click', () => {
    if (lessonStep > 1) {
      stopSpeech();
      lessonStep -= 1;
      render();
    }
  });

  document.getElementById('btnNextStep')?.addEventListener('click', () => {
    if (lessonStep < 3) {
      stopSpeech();
      lessonStep += 1;
      render();
    }
  });

  document.querySelectorAll('[data-step]').forEach((btn) => {
    btn.addEventListener('click', () => {
      stopSpeech();
      lessonStep = Number(btn.dataset.step);
      render();
    });
  });

  document.getElementById('btnPlayAll')?.addEventListener('click', () => {
    playAllSentences(activeLesson.lesson.sentences);
  });

  document.getElementById('btnStopAudio')?.addEventListener('click', () => {
    stopSpeech();
    render();
  });

  document.getElementById('btnToggleSpeed')?.addEventListener('click', () => {
    speechRate = speechRate === 1.0 ? 0.75 : 1.0;
    render();
  });

  document.querySelectorAll('[data-speak-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.speakIdx);
      activeSpeakingIdx = idx;
      speakText(activeLesson.lesson.sentences[idx].en, speechRate, () => {
        activeSpeakingIdx = -1;
        render();
      });
      render();
    });
  });

  document.querySelectorAll('[data-speak]').forEach((btn) => {
    btn.addEventListener('click', () => {
      speakText(btn.dataset.speak, speechRate);
    });
  });

  document.querySelectorAll('[data-mic-key]').forEach((btn) => {
    btn.addEventListener('click', () => {
      startPronunciationCheck(btn.dataset.micKey, btn.dataset.micText);
    });
  });

  document.querySelectorAll('[data-manual-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const key = btn.dataset.manualToggle;
      manualCheckKey = manualCheckKey === key ? null : key;
      render();
    });
  });

  document.querySelectorAll('.manual-speech-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fd = new FormData(form);
      const spoken = String(fd.get('spoken') || '').trim();
      if (!spoken) return;
      const key = form.dataset.manualKey;
      const expected = form.dataset.manualText;
      speechResults[key] = evaluatePronunciation(expected, spoken);
      manualCheckKey = null;
      render();
    });
  });

  // Quiz
  document.getElementById('btnStartQuiz')?.addEventListener('click', () => {
    quizStarted = true;
    quizIndex = 0;
    quizSelected = null;
    quizScore = 0;
    render();
  });

  document.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.quizOpt);
      quizSelected = idx;
      if (idx === activeLesson.lesson.quiz[quizIndex].correctIndex) {
        quizScore += 1;
      }
      render();
    });
  });

  document.getElementById('btnNextQuestion')?.addEventListener('click', () => {
    quizIndex += 1;
    quizSelected = null;
    render();
  });

  document.getElementById('btnRetryQuiz')?.addEventListener('click', () => {
    quizIndex = 0;
    quizSelected = null;
    quizScore = 0;
    render();
  });

  document.getElementById('btnGoStep3')?.addEventListener('click', () => {
    lessonStep = 3;
    render();
  });

  document.getElementById('btnAddDeck')?.addEventListener('click', () => {
    addLessonDeckToSRS(activeLesson.lesson);
  });

  document.getElementById('btnFinishLesson')?.addEventListener('click', completeActiveLesson);
  document.getElementById('btnFinishLessonFooter')?.addEventListener('click', completeActiveLesson);

  // Flashcards
  document.getElementById('btnRevealCard')?.addEventListener('click', () => {
    showCardAnswer = true;
    render();
  });

  document.querySelectorAll('[data-srs]').forEach((btn) => {
    btn.addEventListener('click', () => {
      reviewCard(btn.dataset.card, Number(btn.dataset.srs));
    });
  });

  document.getElementById('customCardForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.cards.push({
      id: `custom-${Date.now()}`,
      en: String(fd.get('en')).trim(),
      pt: String(fd.get('pt')).trim(),
      note: 'Card personalizado',
      interval: 0,
      repetitions: 0,
      ease: 2.5,
      nextDue: Date.now()
    });
    saveState();
    showToast('Flashcard adicionado!');
    render();
  });

  // Notebook
  document.getElementById('noteForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    state.notes.unshift({
      id: `note-${Date.now()}`,
      en: String(fd.get('en')).trim(),
      pt: String(fd.get('pt')).trim(),
      createdAt: todayISO()
    });
    saveState();
    showToast('Anotação salva!');
    render();
  });

  document.querySelectorAll('[data-del-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.notes = state.notes.filter((n) => n.id !== btn.dataset.delNote);
      saveState();
      render();
    });
  });

  document.getElementById('btnExport')?.addEventListener('click', () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `fluent-offline-backup-${todayISO()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  document.getElementById('importInput')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        state = { ...structuredClone(defaultState), ...parsed };
        saveState();
        showToast('Backup importado com sucesso!');
        render();
      } catch {
        showToast('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
  });
}

// Topbar navigation
document.querySelectorAll('.nav-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    stopSpeech();
    route = btn.dataset.route;
    render();
  });
});

document.getElementById('brandHome')?.addEventListener('click', () => {
  stopSpeech();
  route = 'dashboard';
  render();
});

window.addEventListener('online', updateTopbarMeta);
window.addEventListener('offline', updateTopbarMeta);

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  const installBtn = document.getElementById('installBtn');
  installBtn.classList.remove('hidden');
  installBtn.onclick = async () => {
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    installBtn.classList.add('hidden');
  };
});

if ('serviceWorker' in navigator) {
  let refreshing = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!refreshing) {
      refreshing = true;
      window.location.reload();
    }
  });
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
      reg.update().catch(() => {});
    }).catch(() => {});
  });
}

render();

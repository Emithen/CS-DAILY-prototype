// 퀴즈 풀이 화면: 문제 상태(A) → 채점/해설 상태(B) → 다음 문제 반복
// 진입 방식 2가지:
//   quiz.html?category=network  → 카테고리 풀이 (홈에서 진입)
//   quiz.html?concept=hash-table → 개념 연결 문제 풀이 (위키에서 진입)
// 위키로 갔다가 뒤로가기로 돌아와도 흐름이 유지되도록 sessionStorage에 진행 상태를 저장한다.

const params = new URLSearchParams(location.search);
const categoryParam = params.get("category");
const conceptParam = params.get("concept");

let pool, quizKey, labelText;

if (conceptParam) {
  const concept = getConcept(conceptParam);
  pool = getQuestionsByConcept(conceptParam);
  quizKey = "concept:" + conceptParam;
  labelText = `개념 퀴즈 · ${concept ? concept.title : conceptParam}`;
} else {
  const category = getCategory(categoryParam);
  pool = getQuestionsByCategory(categoryParam);
  quizKey = "category:" + categoryParam;
  labelText = `${category ? category.name : "알 수 없는 카테고리"} 퀴즈`;
}

document.getElementById("quiz-label").textContent = labelText;

// ── 진행 상태 (뒤로가기 복귀 대응) ──
const STORAGE_KEY = "cs-daily-quiz-state";

function loadState() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    if (saved && saved.key === quizKey && saved.index < pool.length) {
      return saved;
    }
  } catch (e) {}
  return { key: quizKey, index: 0, phase: "question", selected: null };
}

function saveState() {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

let state = loadState();
const root = document.getElementById("quiz-root");

function render() {
  saveState();
  if (state.index >= pool.length) return renderDone();
  const q = pool[state.index];
  if (state.phase === "question") renderQuestion(q);
  else renderFeedback(q);
}

// ── 상태 A: 문제 풀이 ──
function renderQuestion(q) {
  root.innerHTML = `
    <div class="card question-card">
      <p style="font-size:13px;color:var(--text-sub);margin:0 0 8px;font-weight:600;">
        ${state.index + 1}번째 문제
      </p>
      <h2 class="question-text">${q.text}</h2>
      <ul class="choices">
        ${q.choices
          .map(
            (c, i) => `
          <li><button class="choice" data-i="${i}">
            <span class="num">${i + 1}</span><span>${c}</span>
          </button></li>`
          )
          .join("")}
      </ul>
      <div class="quiz-actions">
        <button class="btn btn-primary" id="submit-btn" disabled>제출하기</button>
      </div>
    </div>`;

  root.querySelectorAll(".choice").forEach((btn) => {
    btn.addEventListener("click", () => {
      root.querySelectorAll(".choice").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      state.selected = Number(btn.dataset.i);
      document.getElementById("submit-btn").disabled = false;
    });
  });

  document.getElementById("submit-btn").addEventListener("click", () => {
    if (state.selected === null) return;
    state.phase = "feedback";
    render();
  });
}

// ── 상태 B: 채점 + 해설 ──
function renderFeedback(q) {
  const isCorrect = state.selected === q.answer;
  const relatedCards = q.conceptIds
    .map((id) => {
      const c = getConcept(id);
      if (!c) return "";
      return `
        <a class="card concept-link-card" href="concept.html?id=${c.id}">
          <div>
            <div class="t">${c.title}</div>
            <div class="s">${c.summary}</div>
          </div>
          <span class="arrow">위키에서 정리하기 →</span>
        </a>`;
    })
    .join("");

  root.innerHTML = `
    <div class="card question-card">
      <div class="feedback-banner ${isCorrect ? "correct" : "wrong"}">
        ${isCorrect ? "⭕ 정답이에요!" : "❌ 아쉬워요, 오답이에요"}
      </div>
      <h2 class="question-text">${q.text}</h2>
      <ul class="choices">
        ${q.choices
          .map((c, i) => {
            let cls = "choice";
            if (i === q.answer) cls += " correct";
            else if (i === state.selected) cls += " wrong";
            return `
            <li><button class="${cls}" disabled>
              <span class="num">${i + 1}</span><span>${c}</span>
            </button></li>`;
          })
          .join("")}
      </ul>
      <div class="explanation">
        <h4>해설</h4>
        <p>${q.explanation}</p>
      </div>
      <div class="related-concepts">
        <h4>이 문제와 연결된 개념</h4>
        ${relatedCards}
      </div>
      <div class="quiz-actions">
        <button class="btn btn-primary" id="next-btn">다음 문제 →</button>
      </div>
    </div>`;

  document.getElementById("next-btn").addEventListener("click", () => {
    state.index += 1;
    state.phase = "question";
    state.selected = null;
    render();
  });
}

// ── 완료 상태 ──
function renderDone() {
  sessionStorage.removeItem(STORAGE_KEY);
  root.innerHTML = `
    <div class="card quiz-done">
      <div class="icon">🎉</div>
      <h2>준비된 문제를 모두 풀었어요</h2>
      <p>${labelText}의 문제 ${pool.length}개를 전부 확인했습니다.</p>
      <div class="actions">
        <a class="btn btn-ghost" href="wiki.html">위키에서 개념 정리하기</a>
        <a class="btn btn-primary" href="index.html">다른 카테고리 풀기</a>
      </div>
    </div>`;
}

if (!pool || pool.length === 0) {
  root.innerHTML = `
    <div class="card quiz-done">
      <div class="icon">🤔</div>
      <h2>문제를 찾을 수 없어요</h2>
      <p>잘못된 경로로 들어왔거나 아직 문제가 준비되지 않았어요.</p>
      <div class="actions">
        <a class="btn btn-primary" href="index.html">홈으로 가기</a>
      </div>
    </div>`;
} else {
  render();
}

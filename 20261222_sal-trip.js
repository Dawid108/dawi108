/* SAL TRIP: ten sam plik obsługuje stronę i Service Workera, aby projekt miał tylko 3 pliki. */
if (typeof ServiceWorkerGlobalScope !== "undefined" && self instanceof ServiceWorkerGlobalScope) {
  const CACHE_NAME = "sal-trip-v1";
  const FILES = ["./", "./index.html", "./style.css", "./script.js"];
  self.addEventListener("install", event => {
    event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(FILES)));
    self.skipWaiting();
  });
  self.addEventListener("activate", event => {
    event.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(key => key !== CACHE_NAME).map(key => caches.delete(key)))));
    self.clients.claim();
  });
  self.addEventListener("fetch", event => {
    if (event.request.method !== "GET") return;
    event.respondWith(caches.match(event.request).then(cached => {
      if (cached) return cached;
      return fetch(event.request).then(response => {
        if (response && response.status === 200 && new URL(event.request.url).origin === self.location.origin) {
          const copy = response.clone();
          caches.open(CACHE_NAME).then(cache => cache.put(event.request, copy));
        }
        return response;
      }).catch(() => caches.match("./index.html"));
    }));
  });
} else {
  // Rejestracja trybu offline. Service Worker działa na HTTPS (np. GitHub Pages) lub localhost.
  if ("serviceWorker" in navigator && location.protocol !== "file:") {
    window.addEventListener("load", () => navigator.serviceWorker.register("./script.js").catch(() => {
      console.info("Tryb offline wymaga hostingu HTTPS lub localhost.");
    }));
  }

  const $ = selector => document.querySelector(selector);
  const $$ = selector => [...document.querySelectorAll(selector)];

  // Menu mobilne
  const menuToggle = $("#menuToggle");
  const mainNav = $("#mainNav");
  menuToggle.addEventListener("click", () => {
    const open = mainNav.classList.toggle("open");
    menuToggle.setAttribute("aria-expanded", String(open));
    menuToggle.textContent = open ? "✕" : "☰";
  });
  $$("#mainNav a").forEach(link => link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.textContent = "☰";
  }));

  // Atrakcje: wyszukiwarka, kategorie i zapis odwiedzonych miejsc.
  const visitedKey = "salTripVisited";
  let visited = JSON.parse(localStorage.getItem(visitedKey) || "[]");
  const attractionCards = $$(".place-card");
  attractionCards.forEach((card, index) => {
    const checkbox = card.querySelector('input[type="checkbox"]');
    checkbox.checked = visited.includes(index);
    card.classList.toggle("is-visited", checkbox.checked);
    checkbox.addEventListener("change", () => {
      if (checkbox.checked && !visited.includes(index)) visited.push(index);
      if (!checkbox.checked) visited = visited.filter(item => item !== index);
      localStorage.setItem(visitedKey, JSON.stringify(visited));
      card.classList.toggle("is-visited", checkbox.checked);
      updateVisited();
    });
  });
  function updateVisited() { $("#visitedCount").textContent = `Odwiedzone: ${visited.length}/20`; }
  updateVisited();

  function filterAttractions() {
    const query = $("#attractionSearch").value.trim().toLocaleLowerCase("pl");
    const category = $("#categoryFilter").value;
    attractionCards.forEach(card => {
      const matchesText = card.textContent.toLocaleLowerCase("pl").includes(query);
      const matchesCategory = category === "all" || card.dataset.category === category;
      card.hidden = !(matchesText && matchesCategory);
    });
  }
  $("#attractionSearch").addEventListener("input", filterAttractions);
  $("#categoryFilter").addEventListener("change", filterAttractions);

  // Wyszukiwanie zwrotów.
  const phrases = $$(".phrase");
  function filterPhrases() {
    const query = $("#phraseSearch").value.trim().toLocaleLowerCase("pl");
    let visible = 0;
    phrases.forEach(item => {
      const show = item.textContent.toLocaleLowerCase("pl").includes(query);
      item.hidden = !show;
      if (show) visible++;
    });
    $("#phraseCount").textContent = `${visible} zwrotów`;
  }
  $("#phraseSearch").addEventListener("input", filterPhrases);
  filterPhrases();
  $$("[data-say]").forEach(button => button.addEventListener("click", () => {
    if (!("speechSynthesis" in window)) {
      alert("Ta przeglądarka nie obsługuje odczytywania tekstu.");
      return;
    }
    speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(button.dataset.say);
    utterance.lang = "pt-PT";
    speechSynthesis.speak(utterance);
  }));

  // Quiz ABCD.
  const questions = [
    {q:"Jaka jest stolica Republiki Zielonego Przylądka?",a:["Espargos","Praia","Santa Maria","Mindelo"],c:1,e:"Praia leży na wyspie Santiago."},
    {q:"Na której wyspie znajduje się hotel i kurort Santa Maria?",a:["Sal","Fogo","Santiago","Boa Vista"],c:0,e:"Santa Maria znajduje się na południu wyspy Sal."},
    {q:"Jaka jest waluta Cabo Verde?",a:["Euro","Escudo (CVE)","Frank CFA","Real"],c:1,e:"Walutą jest escudo Republiki Zielonego Przylądka."},
    {q:"Jaki język jest językiem urzędowym kraju?",a:["Hiszpański","Angielski","Portugalski","Francuski"],c:2,e:"Portugalski jest językiem urzędowym, a kreolski jest powszechnie używany."},
    {q:"Co można zobaczyć w Pedra de Lume?",a:["Lodowiec","Saliny w kraterze wulkanu","Wodospad","Las tropikalny"],c:1,e:"Pedra de Lume to dawne i obecne saliny w kraterze wulkanicznym."},
    {q:"Jak nazywa się słynna atrakcja z efektem niebieskiego oka?",a:["Terra Boa","Blue Eye – Buracona","Monte Curral","Kite Beach"],c:1,e:"Blue Eye znajduje się w rejonie Buracona."},
    {q:"Jaki ocean otacza wyspę Sal?",a:["Spokojny","Indyjski","Arktyczny","Atlantycki"],c:3,e:"Wyspy Zielonego Przylądka leżą na Oceanie Atlantyckim."},
    {q:"Ile głównych wysp ma archipelag Cabo Verde?",a:["5","7","10","15"],c:2,e:"Archipelag składa się z dziesięciu głównych wysp."},
    {q:"Jaki ruch drogowy obowiązuje na Sal?",a:["Lewostronny","Prawostronny","Tylko jednokierunkowy","Nie ma dróg"],c:1,e:"Obowiązuje ruch prawostronny, tak jak w Polsce."},
    {q:"Jak nazywa się tradycyjne danie Cabo Verde?",a:["Cachupa","Paella","Sushi","Pierogi"],c:0,e:"Cachupa to sycące danie m.in. z kukurydzy i fasoli."},
    {q:"Z kim Cabo Verde zremisowało 0:0 na mundialu 2026?",a:["Brazylią","Hiszpanią","Polską","Francją"],c:1,e:"Mecz Cabo Verde z Hiszpanią zakończył się wynikiem 0:0."},
    {q:"Jak nazywa się bramkarz Cabo Verde, który zasłynął na mundialu 2026?",a:["Vozinha","Ronaldo","Ederson","Courtois"],c:0,e:"Vozinha był jednym z bohaterów historycznego występu reprezentacji."}
  ];
  let questionIndex = 0, currentScore = 0, answered = false;
  const statsKey = "salTripQuizStats";
  let stats = JSON.parse(localStorage.getItem(statsKey) || '{"total":0,"best":0,"games":0}');
  function renderStats() {
    $("#totalPoints").textContent = stats.total;
    $("#bestScore").textContent = stats.best;
    $("#gamesPlayed").textContent = stats.games;
  }
  function showQuestion() {
    answered = false;
    const item = questions[questionIndex];
    $("#questionNumber").textContent = `PYTANIE ${questionIndex + 1}/${questions.length}`;
    $("#liveScore").textContent = `Wynik: ${currentScore}`;
    $("#questionText").textContent = item.q;
    $("#progressBar").style.width = `${questionIndex / questions.length * 100}%`;
    $("#feedback").textContent = "";
    $("#feedback").className = "feedback";
    $("#nextQuestion").disabled = true;
    $("#nextQuestion").textContent = questionIndex === questions.length - 1 ? "Zakończ quiz ✓" : "Następne pytanie →";
    $("#answers").innerHTML = "";
    item.a.forEach((answer, index) => {
      const button = document.createElement("button");
      button.className = "answer";
      button.textContent = `${String.fromCharCode(65 + index)}. ${answer}`;
      button.addEventListener("click", () => chooseAnswer(index));
      $("#answers").appendChild(button);
    });
  }
  function chooseAnswer(selected) {
    if (answered) return;
    answered = true;
    const item = questions[questionIndex];
    const buttons = $$(".answer");
    buttons.forEach((button, index) => {
      button.disabled = true;
      if (index === item.c) button.classList.add("correct");
      if (index === selected && selected !== item.c) button.classList.add("wrong");
    });
    const good = selected === item.c;
    if (good) currentScore++;
    $("#feedback").textContent = `${good ? "Dobrze! " : "Nie tym razem. "}${item.e}`;
    $("#feedback").className = `feedback ${good ? "good" : "bad"}`;
    $("#liveScore").textContent = `Wynik: ${currentScore}`;
    $("#nextQuestion").disabled = false;
  }
  function finishQuiz() {
    stats.total += currentScore;
    stats.best = Math.max(stats.best, currentScore);
    stats.games++;
    localStorage.setItem(statsKey, JSON.stringify(stats));
    renderStats();
    $("#questionNumber").textContent = "QUIZ UKOŃCZONY";
    $("#progressBar").style.width = "100%";
    $("#questionText").textContent = `Twój wynik: ${currentScore}/${questions.length}`;
    $("#answers").innerHTML = "";
    $("#feedback").textContent = currentScore >= 10 ? "Świetnie! Znasz już sporo faktów o Cabo Verde." : currentScore >= 7 ? "Bardzo dobrze! Jeszcze kilka ciekawostek i będzie komplet." : "Dobra próba! Przejrzyj przewodnik i spróbuj ponownie.";
    $("#feedback").className = "feedback good";
    $("#nextQuestion").disabled = false;
    $("#nextQuestion").textContent = "Zagraj ponownie ↻";
    $("#nextQuestion").dataset.restart = "true";
  }
  $("#nextQuestion").addEventListener("click", () => {
    if ($("#nextQuestion").dataset.restart === "true") {
      $("#nextQuestion").dataset.restart = "false";
      questionIndex = 0; currentScore = 0; showQuestion(); return;
    }
    if (!answered) return;
    if (questionIndex === questions.length - 1) { finishQuiz(); return; }
    questionIndex++; showQuestion();
  });
  $("#resetStats").addEventListener("click", () => {
    if (!confirm("Czy na pewno wyczyścić zapisane wyniki quizu?")) return;
    stats = {total:0,best:0,games:0};
    localStorage.setItem(statsKey, JSON.stringify(stats));
    renderStats();
  });
  renderStats();
  showQuestion();
}

let pages = [];
let capacity = 3;
let step = 0;
let autoTimer = null;

let fifo = {};
let lru = {};

let barChart = null;
let lineChart = null;

function parseInputs() {
  const raw = document.getElementById('referenceInput').value;
  const parsed = raw
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map(Number);
  const cap = Number(document.getElementById('capacityInput').value);

  if (!parsed.length || parsed.some((n) => !Number.isInteger(n) || n < 0)) {
    alert('Please enter valid non-negative integers for the page reference string.');
    return false;
  }
  if (!Number.isInteger(cap) || cap < 1 || cap > 10) {
    alert('Number of frames must be an integer between 1 and 10.');
    return false;
  }
  pages = parsed;
  capacity = cap;
  return true;
}

function resetSim() {
  stopAutoPlay();
  if (!parseInputs()) return;
  step = 0;
  fifo = {
    frames: Array(capacity).fill(null),
    pointer: 0,
    hits: 0,
    faults: 0,
    history: [],
    faultCurve: [],
    lastIndex: -1,
    lastStatus: 'READY',
  };
  lru = {
    frames: Array(capacity).fill(null),
    lastUsed: Array(capacity).fill(-1),
    hits: 0,
    faults: 0,
    history: [],
    faultCurve: [],
    lastIndex: -1,
    lastStatus: 'READY',
  };
  renderAll();
}

function stepForward() {
  if (step === 0 && !parseInputs()) return;
  if (step >= pages.length) {
    stopAutoPlay();
    return;
  }
  const page = pages[step];

  // FIFO step
  const fifoIdx = fifo.frames.indexOf(page);
  if (fifoIdx !== -1) {
    fifo.hits++;
    fifo.lastIndex = fifoIdx;
    fifo.lastStatus = 'HIT';
  } else {
    fifo.faults++;
    fifo.frames[fifo.pointer] = page;
    fifo.lastIndex = fifo.pointer;
    fifo.pointer = (fifo.pointer + 1) % capacity;
    fifo.lastStatus = 'FAULT';
  }
  fifo.faultCurve.push(fifo.faults);
  fifo.history.push({
    step: step + 1,
    page,
    frames: [...fifo.frames],
    status: fifo.lastStatus,
  });

  // LRU step
  const lruIdx = lru.frames.indexOf(page);
  if (lruIdx !== -1) {
    lru.hits++;
    lru.lastUsed[lruIdx] = step;
    lru.lastIndex = lruIdx;
    lru.lastStatus = 'HIT';
  } else {
    lru.faults++;
    let target = lru.frames.indexOf(null);
    if (target === -1) {
      target = 0;
      for (let j = 1; j < capacity; j++) {
        if (lru.lastUsed[j] < lru.lastUsed[target]) target = j;
      }
    }
    lru.frames[target] = page;
    lru.lastUsed[target] = step;
    lru.lastIndex = target;
    lru.lastStatus = 'FAULT';
  }
  lru.faultCurve.push(lru.faults);
  lru.history.push({
    step: step + 1,
    page,
    frames: [...lru.frames],
    status: lru.lastStatus,
  });

  step++;
  renderAll();

  if (step >= pages.length) stopAutoPlay();
}

function runAll() {
  resetSim();
  while (step < pages.length) {
    stepForward();
  }
}

function toggleAutoPlay() {
  if (autoTimer) {
    stopAutoPlay();
  } else {
    if (step >= pages.length) resetSim();
    document.getElementById('autoBtn').textContent = '⏸ Pause';
    autoTimer = setInterval(stepForward, 650);
  }
}

function stopAutoPlay() {
  if (autoTimer) {
    clearInterval(autoTimer);
    autoTimer = null;
  }
  document.getElementById('autoBtn').textContent = '⏱ Auto-Play';
}

function setPreset(str) {
  document.getElementById('referenceInput').value = str;
  resetSim();
}

function generateRandom() {
  const arr = Array.from({ length: 12 }, () => Math.floor(Math.random() * 7));
  setPreset(arr.join(', '));
}

function renderFrames(elId, state) {
  const el = document.getElementById(elId);
  el.innerHTML = state.frames
    .map((val, idx) => {
      let cls = 'frame-box';
      if (idx === state.lastIndex) {
        cls += state.lastStatus === 'HIT' ? ' hit' : ' fault';
      }
      return `<div class="${cls}"><span class="f-label">Frame ${idx + 1}</span><span class="f-val">${val === null ? '—' : val}</span></div>`;
    })
    .join('');
}

function renderHistory(elId, history) {
  const el = document.getElementById(elId);
  el.innerHTML = history
    .map((row) => {
      const fStr = row.frames.map((v) => (v === null ? '-' : v)).join(' ');
      const cls = row.status === 'HIT' ? 'c-hit' : 'c-fault';
      return `<tr><td>${row.step}</td><td>${row.page}</td><td>[ ${fStr} ]</td><td class="${cls}">${row.status}</td></tr>`;
    })
    .join('');
  el.parentElement.parentElement.scrollTop = el.parentElement.parentElement.scrollHeight;
}

function updateMetrics(prefix, state) {
  const total = state.hits + state.faults;
  document.getElementById(`${prefix}Hits`).textContent = state.hits;
  document.getElementById(`${prefix}Faults`).textContent = state.faults;
  document.getElementById(`${prefix}HitRatio`).textContent = total
    ? `${((state.hits / total) * 100).toFixed(1)}%`
    : '0%';
  document.getElementById(`${prefix}FaultRatio`).textContent = total
    ? `${((state.faults / total) * 100).toFixed(1)}%`
    : '0%';

  const badge = document.getElementById(`${prefix}Badge`);
  badge.textContent = state.lastStatus;
  badge.className =
    'badge ' +
    (state.lastStatus === 'HIT'
      ? 'badge-hit'
      : state.lastStatus === 'FAULT'
      ? 'badge-fault'
      : 'badge-idle');
}

function renderRefStrip() {
  const strip = document.getElementById('refStrip');
  const pills = pages
    .map((p, idx) => {
      let cls = 'ref-pill';
      if (idx < step - 1) cls += ' done';
      else if (idx === step - 1) cls += ' current';
      return `<span class="${cls}">${p}</span>`;
    })
    .join('');
  strip.innerHTML = `<span class="ref-label">Reference String:</span>${pills}`;
}

function renderComparison() {
  const winnerEl = document.getElementById('winnerText');
  if (step === 0) {
    winnerEl.textContent = 'Run the simulation to compare FIFO and LRU.';
  } else if (fifo.faults < lru.faults) {
    winnerEl.textContent = `FIFO has fewer page faults (${fifo.faults} vs ${lru.faults}), outperforming LRU by ${lru.faults - fifo.faults} fault(s).`;
  } else if (lru.faults < fifo.faults) {
    winnerEl.textContent = `LRU has fewer page faults (${lru.faults} vs ${fifo.faults}), outperforming FIFO by ${fifo.faults - lru.faults} fault(s).`;
  } else {
    winnerEl.textContent = `Tie! Both FIFO and LRU produced ${fifo.faults} page faults.`;
  }

  const barCtx = document.getElementById('barChart').getContext('2d');
  if (barChart) barChart.destroy();
  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: ['FIFO', 'LRU'],
      datasets: [
        { label: 'Page Faults', data: [fifo.faults, lru.faults], backgroundColor: '#f43f5e', borderRadius: 6 },
        { label: 'Page Hits', data: [fifo.hits, lru.hits], backgroundColor: '#10b981', borderRadius: 6 },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#94a3b8' } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: '#94a3b8', precision: 0 }, grid: { color: '#1e293b' } },
      },
    },
  });

  const lineCtx = document.getElementById('lineChart').getContext('2d');
  if (lineChart) lineChart.destroy();
  lineChart = new Chart(lineCtx, {
    type: 'line',
    data: {
      labels: pages.slice(0, step).map((p, i) => `S${i + 1} (${p})`),
      datasets: [
        {
          label: 'FIFO Faults',
          data: fifo.faultCurve,
          borderColor: '#38bdf8',
          backgroundColor: 'rgba(56,189,248,0.15)',
          tension: 0.25,
          fill: false,
        },
        {
          label: 'LRU Faults',
          data: lru.faultCurve,
          borderColor: '#a78bfa',
          backgroundColor: 'rgba(167,139,250,0.15)',
          tension: 0.25,
          fill: false,
        },
      ],
    },
    options: {
      responsive: true,
      plugins: { legend: { labels: { color: '#94a3b8' } } },
      scales: {
        x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
        y: { beginAtZero: true, ticks: { color: '#94a3b8', precision: 0 }, grid: { color: '#1e293b' } },
      },
    },
  });
}

function renderAll() {
  document.getElementById('stepIndicator').textContent = `Step ${step} / ${pages.length}`;
  renderRefStrip();
  renderFrames('fifoFrames', fifo);
  renderFrames('lruFrames', lru);
  updateMetrics('fifo', fifo);
  updateMetrics('lru', lru);
  renderHistory('fifoHistory', fifo.history);
  renderHistory('lruHistory', lru.history);
  renderComparison();
}

window.addEventListener('DOMContentLoaded', resetSim);

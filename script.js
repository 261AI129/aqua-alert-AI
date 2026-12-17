'use strict';
(() => {
  const HISTORY_KEY = 'aquaalert-leak-history-v1';
  const STATE_KEY = 'aquaalert-demo-leak-state-v1';
  const THRESHOLD_KEY = 'aquaalert-demo-threshold-v1';
  const $ = id => document.getElementById(id);
  let period = 'daily';
  let usage = 12.8;
  let toastTimer;
  let streamPaused = false;

  const samples = {
    daily: [42, 55, 39, 73, 64, 91, 58],
    weekly: [48, 67, 51, 73, 42, 82, 59],
    monthly: [62, 49, 71, 57, 85, 66, 74]
  };
  const labels = {
    daily: ['6a', '8a', '10a', '12p', '2p', '4p', 'Now'],
    weekly: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    monthly: ['1–4', '5–8', '9–12', '13–16', '17–20', '21–24', '25–28']
  };

  function history() {
    try {
      const value = JSON.parse(localStorage.getItem(HISTORY_KEY) || '[]');
      return Array.isArray(value) ? value : [];
    } catch (_) {
      return [];
    }
  }
  function save(items) {
    try { localStorage.setItem(HISTORY_KEY, JSON.stringify(items.slice(0, 100))); }
    catch (_) { toast('Could not save history. Check browser storage settings.'); }
  }
  function isLeaking() {
    try { return localStorage.getItem(STATE_KEY) === 'true'; }
    catch (_) { return false; }
  }
  function setLeaking(value) {
    try { localStorage.setItem(STATE_KEY, String(value)); } catch (_) { /* Storage is optional. */ }
  }
  function threshold() {
    const slider = $('threshold-slider');
    if (slider) return Number(slider.value);
    try {
      const stored = Number(localStorage.getItem(THRESHOLD_KEY));
      if (Number.isFinite(stored) && stored >= 400 && stored <= 900) return stored;
    } catch (_) { /* Use the demo default. */ }
    return 650;
  }
  function toast(message) {
    const element = $('toast');
    if (!element) return;
    element.textContent = message;
    element.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => element.classList.remove('show'), 2600);
  }
  function setClock() {
    const clock = $('clock');
    if (clock) clock.textContent = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  }
  function updateView(value, leak) {
    const set = (id, text) => { const element = $(id); if (element) element.textContent = text; };
    const statusCard = $('status-card');
    if (statusCard) {
      statusCard.classList.toggle('leak', leak);
      statusCard.classList.toggle('safe', !leak);
    }
    set('status-icon', leak ? '!' : '✓');
    set('status-kicker', leak ? 'IMMEDIATE ATTENTION · DEMO' : 'WATER SYSTEM · DEMO');
    set('status-text', leak ? 'LEAKAGE DETECTED' : 'SAFE');
    set('status-message', leak
      ? 'Simulated moisture detected. This is a demo alert, not a live hardware reading.'
      : 'No leak detected in the current demo simulation.');
    set('sensor-value', value);
    set('reading-inline', value);
    set('sensor-condition', leak ? 'Moisture detected' : 'Dry baseline');
    set('measure-condition', leak ? 'Leak state · demo' : 'Dry baseline · demo');
    set('sensor-condition-detail', leak ? 'Moisture detected (simulated)' : 'Dry baseline (simulated)');
    set('sensor-caption', leak
      ? 'Demo sensor crossed the threshold; this is not a live hardware alert.'
      : 'Sensor is simulated. Threshold crossing triggers a demo alert.');
    set('threshold-label', threshold());
    set('threshold-label-copy', threshold());

    const percentage = Math.max(0, Math.min(100, Number(value) / 10.23));
    const fill = $('sensor-meter');
    const miniFill = $('threshold-fill');
    if (fill) fill.style.width = percentage + '%';
    if (miniFill) miniFill.style.width = percentage + '%';
    const markerPosition = Math.max(0, Math.min(100, threshold() / 10.23)) + '%';
    ['threshold-marker', 'threshold-marker-copy'].forEach(id => {
      const marker = $(id);
      if (marker) marker.style.left = markerPosition;
    });
    const sensorRings = $('sensor-rings') || document.querySelector('.sensor-rings');
    if (sensorRings) sensorRings.classList.toggle('alert', leak);

    const insight = $('insight-result');
    if (insight) {
      insight.classList.toggle('leak', leak);
      insight.classList.toggle('safe', !leak);
    }
    set('insight-icon', leak ? '!' : '✓');
    set('insight-heading', leak ? 'Demo leak detected' : 'Baseline looks steady');
    set('insight-body', leak
      ? 'The simulated value crossed the demo threshold. Reset the test when you are done.'
      : 'The simulated sensor reading is below the demo threshold.');

    const test = $('test-button');
    if (test) test.innerHTML = leak ? '↻ &nbsp; RESET TEST' : '◉ &nbsp; TEST LEAKAGE';
    const titles = { overview: 'AquaAlert — Smart overview', leakage: 'AquaAlert — Water leakage', history: 'AquaAlert — Alert history' };
    document.title = leak ? 'Leakage detected — AquaAlert' : (titles[document.body.dataset.page] || document.title);
  }
  function renderHistory() {
    const items = history();
    const count = $('alert-count');
    if (count) count.textContent = items.length.toLocaleString();

    const recentTitle = $('recent-title');
    const recentTime = $('recent-time');
    const recentIcon = $('recent-icon');
    if (items.length && recentTitle) {
      const latest = items[0];
      const date = new Date(latest.at);
      recentTitle.textContent = 'Leak test triggered';
      if (recentTime) recentTime.textContent = Number.isNaN(date.getTime()) ? 'Simulated · saved in this browser' : date.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) + ' · simulated';
      if (recentIcon) recentIcon.classList.add('has-event');
    } else if (recentTitle) {
      recentTitle.textContent = 'No recent demo alerts';
      if (recentTime) recentTime.textContent = 'Run a test to create a local event';
      if (recentIcon) recentIcon.classList.remove('has-event');
    }

    const rows = $('history-rows');
    const empty = $('empty-state');
    if (!rows) return;
    rows.innerHTML = '';
    if (empty) empty.hidden = items.length > 0;
    items.forEach(item => {
      const row = document.createElement('tr');
      const eventCell = document.createElement('td');
      const eventBadge = document.createElement('span');
      const dot = document.createElement('i');
      const sourceCell = document.createElement('td');
      const sourceBadge = document.createElement('span');
      const valueCell = document.createElement('td');
      const dateCell = document.createElement('td');
      eventBadge.className = 'event-badge';
      eventBadge.append(dot, document.createTextNode('Leak test triggered'));
      sourceBadge.className = 'offline-tag';
      sourceBadge.textContent = 'SIMULATED';
      eventCell.append(eventBadge);
      sourceCell.append(sourceBadge);
      const value = Number(item.value);
      valueCell.textContent = (Number.isFinite(value) ? value.toLocaleString() : '—') + ' units';
      const date = new Date(item.at);
      dateCell.textContent = Number.isNaN(date.getTime()) ? 'Unknown time' : date.toLocaleString();
      row.append(eventCell, sourceCell, valueCell, dateCell);
      rows.appendChild(row);
    });
  }
  function renderChart() {
    const chart = $('chart');
    if (!chart) return;
    chart.innerHTML = '';
    samples[period].forEach((value, index) => {
      const column = document.createElement('div');
      column.className = 'bar-col';
      const bar = document.createElement('div');
      bar.className = 'bar';
      bar.style.setProperty('--height', value + '%');
      bar.title = Math.round(value * 1.6) + ' L · simulated';
      const label = document.createElement('small');
      label.textContent = labels[period][index];
      column.append(bar, label);
      chart.appendChild(column);
    });
    const total = $('chart-total');
    if (total) total.textContent = (period === 'daily' ? 'Today' : period === 'weekly' ? 'This week' : 'This month') + ' · demo estimate';
    chart.setAttribute('aria-label', period + ' simulated water usage chart');
  }
  function usageTick() {
    usage += Math.random() < .65 ? 0 : Math.random() * .2;
    const element = $('usage-value');
    if (element) element.textContent = usage.toFixed(1);
  }
  function recordAlert(value) {
    const event = { at: new Date().toISOString(), value: value ?? Math.min(1023, threshold() + 80 + Math.floor(Math.random() * 80)), source: 'demo' };
    const items = history();
    items.unshift(event);
    save(items);
    renderHistory();
    return event;
  }

  const test = $('test-button');
  if (test) test.addEventListener('click', () => {
    if (!isLeaking()) {
      setLeaking(true);
      const event = recordAlert(Math.min(1023, threshold() + 80 + Math.floor(Math.random() * 80)));
      updateView(event.value, true);
      toast('Demo alert saved at ' + new Date(event.at).toLocaleTimeString());
    } else {
      setLeaking(false);
      updateView(Math.max(40, threshold() - 180 + Math.floor(Math.random() * 35)), false);
      toast('Test reset. ESP32 remains disconnected.');
    }
  });

  document.querySelectorAll('.period').forEach(button => button.addEventListener('click', () => {
    period = button.dataset.period;
    document.querySelectorAll('.period').forEach(item => item.classList.toggle('active', item === button));
    renderChart();
  }));

  const slider = $('threshold-slider');
  if (slider) {
    try {
      const stored = Number(localStorage.getItem(THRESHOLD_KEY));
      if (Number.isFinite(stored) && stored >= 400 && stored <= 900) slider.value = String(stored);
    } catch (_) { /* Keep the markup default. */ }
    const label = $('threshold-label');
    if (label) label.textContent = slider.value;
    slider.addEventListener('input', () => {
      try { localStorage.setItem(THRESHOLD_KEY, slider.value); } catch (_) { /* Storage is optional. */ }
      if (label) label.textContent = slider.value;
      toast('Demo threshold set to ' + slider.value + ' ADC units');
      updateView(Number($('sensor-value')?.textContent) || 0, isLeaking());
    });
  }
  const diagnostic = $('diagnostic-button');
  if (diagnostic) diagnostic.addEventListener('click', () => {
    if (isLeaking()) { toast('Leak state active. Reset the test before running a diagnostic.'); return; }
    updateView(Math.max(50, threshold() - 180 + Math.floor(Math.random() * 35)), false);
    toast('Demo diagnostic complete · sensor baseline looks safe');
  });
  const stream = $('stream-toggle');
  if (stream) stream.addEventListener('click', () => {
    streamPaused = !streamPaused;
    stream.textContent = streamPaused ? 'Resume demo stream' : 'Pause demo stream';
    stream.setAttribute('aria-pressed', String(!streamPaused));
    toast(streamPaused ? 'Simulated readings paused' : 'Simulated readings resumed');
  });

  const clear = $('clear-button');
  if (clear) clear.addEventListener('click', () => {
    if (!history().length) { toast('There is no alert history to clear.'); return; }
    if (confirm('Clear all saved leakage history from this browser?')) {
      save([]);
      renderHistory();
      toast('Browser alert history cleared.');
    }
  });
  const download = $('download-button');
  if (download) download.addEventListener('click', () => {
    const items = history();
    if (!items.length) { toast('No alert history to download yet.'); return; }
    const csv = ['event,source,sensor_value,date_time', ...items.map(item => `Leak test triggered,Simulated,${Number(item.value) || 0},"${new Date(item.at).toLocaleString()}"`)].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'aquaalert-leakage-history.csv';
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast('Leakage history downloaded as CSV.');
  });
  document.querySelectorAll('.nav-link').forEach(link => link.addEventListener('click', () => {
    document.querySelectorAll('.nav-link').forEach(item => item.classList.toggle('selected', item === link));
  }));

  setClock();
  setInterval(setClock, 1000);
  renderHistory();
  renderChart();
  usageTick();
  setInterval(usageTick, 7000);
  const leakingOnLoad = isLeaking();
  const initialValue = leakingOnLoad ? Math.min(1023, Math.max(820, threshold() + 80)) : Math.max(50, threshold() - 180 + Math.floor(Math.random() * 35));
  updateView(initialValue, leakingOnLoad);
  setInterval(() => {
    if (streamPaused || isLeaking()) return;
    const baseline = Math.max(40, threshold() - 180);
    const nextValue = Math.max(0, Math.min(threshold() - 80, baseline + Math.floor(Math.random() * 35)));
    updateView(nextValue, false);
  }, 3000);
})();

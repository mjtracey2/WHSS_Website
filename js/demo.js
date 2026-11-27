/* WHSS — simulated alarm panel (Home page).
   Purely a front-end demo: no codes, no network, no storage. */
(function () {
  'use strict';

  var panel = document.getElementById('panel');
  if (!panel) return;

  var ENTRY_DELAY = 10;   // seconds (real systems often use 30; shortened for the demo)
  var MAX_ROWS = 10;

  var statusLabel = document.getElementById('status-label');
  var statusDetail = document.getElementById('status-detail');
  var banner = document.getElementById('alarm-banner');
  var logBody = document.getElementById('log-body');
  var modeButtons = panel.querySelectorAll('[data-mode]');

  var SENSORS = {
    Z01: { name: 'Front door', kind: 'entry' },
    Z02: { name: 'Back window', kind: 'perimeter' },
    Z03: { name: 'Living room motion', kind: 'interior' },
    CAM1: { name: 'Garage camera', kind: 'camera' }
  };

  var STATES = {
    disarmed: { label: 'Disarmed', detail: 'Sensors will chime but not sound the alarm.' },
    stay: { label: 'Armed Stay', detail: 'Doors and windows are armed. Interior motion is ignored so you can move around.' },
    away: { label: 'Armed Away', detail: 'Every sensor is armed. Opening the front door starts the entry delay.' },
    entry: { label: 'Entry delay', detail: 'Front door opened. Disarm before the countdown ends.' },
    alarm: { label: 'ALARM', detail: 'The siren is sounding. Press Disarm to cancel.' }
  };

  var state = 'disarmed';
  var armedMode = null;   // 'stay' or 'away' while armed
  var timer = null;
  var remaining = 0;

  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function now() {
    var d = new Date();
    return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds());
  }

  function log(device, text, type) {
    var empty = logBody.querySelector('.log-empty');
    if (empty) empty.remove();

    var tr = document.createElement('tr');
    if (type) tr.className = 'evt-' + type;
    var cells = [now(), device, text];
    cells.forEach(function (value, i) {
      var td = document.createElement('td');
      if (i === 1) {
        var code = document.createElement('code');
        code.textContent = value;
        td.appendChild(code);
      } else {
        td.textContent = value;
      }
      tr.appendChild(td);
    });
    logBody.insertBefore(tr, logBody.firstChild);

    while (logBody.rows.length > MAX_ROWS) logBody.deleteRow(-1);
  }

  function setState(next) {
    state = next;
    panel.setAttribute('data-state', next);
    statusLabel.textContent = STATES[next].label;
    statusDetail.textContent = STATES[next].detail;

    var locked = next === 'entry' || next === 'alarm';
    modeButtons.forEach(function (btn) {
      var mode = btn.getAttribute('data-mode');
      if (mode === 'disarmed') return;
      btn.setAttribute('aria-pressed', String(armedMode === mode && next !== 'disarmed'));
      btn.disabled = locked;
    });

    if (next !== 'entry' && next !== 'alarm') banner.textContent = '';
  }

  function stopTimer() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function startEntryDelay() {
    remaining = ENTRY_DELAY;
    setState('entry');
    banner.textContent = 'Entry delay: disarm within ' + remaining + ' seconds.';
    timer = setInterval(function () {
      remaining -= 1;
      if (remaining <= 0) {
        stopTimer();
        triggerAlarm('Z01', 'Entry delay expired');
      } else {
        banner.textContent = 'Entry delay: disarm within ' + remaining + ' seconds.';
      }
    }, 1000);
  }

  function triggerAlarm(id, reason) {
    stopTimer();
    setState('alarm');
    banner.textContent = 'ALARM: ' + SENSORS[id].name + ' (' + id + '). On a Pro plan the monitoring centre would call you now (simulated).';
    log(id, 'ALARM: ' + reason, 'alarm');
    log('PANEL', 'Siren on; monitoring centre alerted (simulated)', 'alarm');
  }

  function arm(mode) {
    if (state === 'entry' || state === 'alarm') return;
    if (state === mode) {
      statusDetail.textContent = 'Already ' + STATES[mode].label.toLowerCase() + '. ' + STATES[mode].detail;
      return;
    }
    armedMode = mode;
    setState(mode);
    log('PANEL', 'System ' + STATES[mode].label.toLowerCase(), 'armed');
  }

  function disarm() {
    stopTimer();
    if (state === 'disarmed') {
      statusDetail.textContent = 'Already disarmed. ' + STATES.disarmed.detail;
      return;
    }
    var wasAlarm = state === 'alarm';
    armedMode = null;
    setState('disarmed');
    if (wasAlarm) {
      log('PANEL', 'Alarm cancelled by homeowner; siren off', 'ok');
    } else {
      log('PANEL', 'System disarmed', 'ok');
    }
  }

  function sensor(id) {
    var s = SENSORS[id];

    if (s.kind === 'camera') {
      log(id, 'Person detected; 10-second clip saved');
      if (state !== 'disarmed') log('PANEL', 'Push notification sent to homeowner (simulated)');
      return;
    }

    var action = s.kind === 'interior' ? 'Motion detected' : s.name + ' opened';

    switch (state) {
      case 'disarmed':
        log(id, action + (s.kind === 'interior' ? ' (no action while disarmed)' : ' (chime)'));
        break;
      case 'stay':
        if (s.kind === 'interior') { log(id, action + ' (ignored in Arm Stay)'); break; }
        if (s.kind === 'entry') { log(id, action + '; entry delay started', 'armed'); startEntryDelay(); break; }
        triggerAlarm(id, action);
        break;
      case 'away':
        if (s.kind === 'entry') { log(id, action + '; entry delay started', 'armed'); startEntryDelay(); break; }
        triggerAlarm(id, action);
        break;
      case 'entry':
        if (s.kind === 'interior' || s.kind === 'entry') { log(id, action + ' during entry delay'); break; }
        triggerAlarm(id, action);
        break;
      case 'alarm':
        log(id, action + ' (alarm already active)', 'alarm');
        break;
    }
  }

  modeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var mode = btn.getAttribute('data-mode');
      if (mode === 'disarmed') disarm(); else arm(mode);
    });
  });

  document.querySelectorAll('[data-sensor]').forEach(function (btn) {
    btn.addEventListener('click', function () { sensor(btn.getAttribute('data-sensor')); });
  });

  document.getElementById('clear-log').addEventListener('click', function () {
    logBody.innerHTML = '<tr class="log-empty"><td colspan="3">Log cleared.</td></tr>';
  });

  setState('disarmed');
})();

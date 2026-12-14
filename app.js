'use strict';

const $ = (id) => document.getElementById(id);
const emailConfig = { serviceId: 'service_h0c3sfq', templateId: 'template_n8zb2uc', publicKey: 'Xvws6NdkAlLfu_V-4' };
const detailsForm = $('details-form');
const peopleForm = $('people-form');
const sendPanel = $('send-panel');
let participants = [];
let assignments = null;
let sent = new Set();
let sending = false;

function showStep(step) {
  detailsForm.hidden = step !== 1;
  peopleForm.hidden = step !== 2;
  sendPanel.hidden = step !== 3;
  $('step-count').textContent = `0${step} / 03`;
  $('progress-fill').style.width = `${step * 100 / 3}%`;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function renderPeople(count) {
  const existing = [...document.querySelectorAll('.person')].map(row => ({name: row.querySelector('[name=name]').value, email: row.querySelector('[name=email]').value}));
  const container = $('people-fields');
  container.replaceChildren();
  for (let i = 0; i < count; i++) {
    const row = document.createElement('div');
    row.className = 'person';
    const number = document.createElement('span');
    number.className = 'person-number';
    number.textContent = String(i + 1).padStart(2, '0');
    const name = document.createElement('input');
    name.name = 'name'; name.required = true; name.maxLength = 100; name.placeholder = 'Name'; name.setAttribute('aria-label', `Player ${i + 1} name`); name.value = existing[i]?.name || '';
    const email = document.createElement('input');
    email.name = 'email'; email.type = 'email'; email.required = true; email.maxLength = 254; email.placeholder = 'Email address'; email.setAttribute('aria-label', `Player ${i + 1} email address`); email.value = existing[i]?.email || '';
    row.append(number, name, email);
    container.append(row);
  }
}

detailsForm.addEventListener('submit', event => {
  event.preventDefault();
  const count = Number($('count').value);
  if (!Number.isInteger(count) || count < 2 || count > 20) { $('count').setCustomValidity('Choose between 2 and 20 players.'); $('count').reportValidity(); return; }
  $('count').setCustomValidity('');
  if (!$('budget').value.trim()) { $('budget').setCustomValidity('Enter a budget.'); $('budget').reportValidity(); return; }
  renderPeople(count);
  showStep(2);
});
$('count').addEventListener('input', () => $('count').setCustomValidity(''));
$('budget').addEventListener('input', () => $('budget').setCustomValidity(''));
$('back-details').addEventListener('click', () => showStep(1));
$('back-people').addEventListener('click', () => { if (!assignments) showStep(2); });

peopleForm.addEventListener('submit', event => {
  event.preventDefault();
  const players = [...document.querySelectorAll('.person')].map(row => ({name: row.querySelector('[name=name]').value.trim(), email: row.querySelector('[name=email]').value.trim()}));
  if (players.some(player => !player.name)) { $('people-error').textContent = 'Please enter a name for every player.'; return; }
  if (new Set(players.map(player => player.email.toLowerCase())).size !== players.length) { $('people-error').textContent = 'Please use a different email address for each player.'; return; }
  $('people-error').textContent = '';
  participants = players;
  const date = new Date(`${$('event-date').value}T12:00:00`);
  const dateText = new Intl.DateTimeFormat(undefined, {year: 'numeric', month: 'short', day: 'numeric'}).format(date);
  $('summary').replaceChildren(...[`${players.length} players`, $('budget').value.trim(), dateText].map(value => { const span = document.createElement('span'); span.textContent = value; return span; }));
  showStep(3);
});

// Shuffle a single cycle using rejection sampling to avoid modulo bias.
function randomBelow(max) {
  const limit = Math.floor(0x100000000 / max) * max;
  const value = new Uint32Array(1);
  do { crypto.getRandomValues(value); } while (value[0] >= limit);
  return value[0] % max;
}
function draw(players) {
  const order = players.map((_, index) => index);
  for (let i = order.length - 1; i > 0; i--) {
    const j = randomBelow(i + 1);
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order.map((giver, i) => ({giver: players[giver], recipient: players[order[(i + 1) % order.length]]}));
}
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));

$('send-button').addEventListener('click', async () => {
  if (sending) return;
  if (!assignments) {
    if (!window.crypto?.getRandomValues) { $('send-status').className = 'status error'; $('send-status').textContent = 'A secure browser connection is required to draw names.'; return; }
    assignments = draw(participants);
    $('back-people').hidden = true;
    window.addEventListener('beforeunload', warnBeforeLeaving);
  }
  sending = true;
  $('send-button').disabled = true;
  $('send-status').className = 'status';
  let failed = 0;
  for (let i = 0; i < assignments.length; i++) {
    if (sent.has(i)) continue;
    const {giver, recipient} = assignments[i];
    $('send-status').textContent = `Sending ${sent.size + 1} of ${assignments.length}… Please keep this page open.`;
    try {
      const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({service_id: emailConfig.serviceId, template_id: emailConfig.templateId, user_id: emailConfig.publicKey, template_params: {to_name: giver.name, to_email: giver.email, recipient_name: recipient.name, budget: $('budget').value.trim(), event_date: $('event-date').value}})
      });
      if (!response.ok) throw new Error(await response.text());
      sent.add(i);
    } catch (error) { failed++; console.error('Email request failed:', error); }
    await pause(1200);
  }
  sending = false;
  if (failed) {
    $('send-status').className = 'status error';
    $('send-status').textContent = `${sent.size} of ${assignments.length} emails accepted; ${failed} could not be confirmed. Check EmailJS delivery history, then retry. A network interruption can make delivery uncertain, so retrying may send a duplicate.`;
    $('send-button').disabled = false;
    $('send-button').firstChild.textContent = 'Retry unconfirmed emails ';
  } else {
    window.removeEventListener('beforeunload', warnBeforeLeaving);
    $('send-status').textContent = `All ${sent.size} emails were accepted for sending. Let the gifting begin!`;
    $('send-button').firstChild.textContent = 'All done ';
    $('send-button').disabled = true;
  }
});
function warnBeforeLeaving(event) { event.preventDefault(); event.returnValue = ''; }

'use strict';
import { services, calculateEstimate } from './pricing.js?v=launch-2';
import { studio } from './studio-config.js?v=launch-2';
const money = value => new Intl.NumberFormat('ru-RU').format(value) + ' ₽';
const form = document.querySelector('#estimate-form');
const total = document.querySelector('#total');
const carNames = { '1': 'Седан / Купе', '1.2': 'Кроссовер', '1.4': 'Внедорожник' };
function calculate() {
  const data = new FormData(form);
  const result = calculateEstimate(data.getAll('service'), data.get('car'));
  total.value = result.selected.length ? 'от ' + money(result.amount) : 'Выберите услугу';
  total.classList.toggle('no-selection', !result.selected.length);
  const list = document.querySelector('#price-breakdown');
  list.replaceChildren();
  result.lines.forEach(line => {
    const item = document.createElement('li');
    const label = document.createElement('span');
    const price = document.createElement('strong');
    label.textContent = line.label;
    price.textContent = money(line.amount);
    item.append(label, price);
    list.append(item);
  });
  document.querySelector('#wash-price').textContent = result.preparationIncluded ? 'Включена' : '3 500 ₽';
  document.querySelector('#preparation-note').textContent = result.preparationIncluded
    ? 'Мойка и общая подготовка кузова уже включены. В сочетании полировки и керамики подготовка оплачивается один раз. Коррекцию лака выбираем отдельно от керамики.'
    : 'Можно выбрать несколько услуг. Цены учитывают выбранный тип кузова.';
  return { ...result, car: carNames[data.get('car')] };
}
form.addEventListener('change', calculate);
// Строка услуги выбирает её в калькуляторе, сохраняя другие выбранные услуги.
document.querySelectorAll('[data-service]').forEach(button => {
  button.addEventListener('click', () => {
    form.querySelector(`[value="${button.dataset.service}"]`).checked = true;
    calculate();
    document.querySelector('#configurator').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
  });
});
// Каждый блок сравнения управляет только собственным изображением.
document.querySelectorAll('.comparison').forEach(comparison => {
  const range = comparison.querySelector('input[type="range"]');
  const updateComparison = () => {
    comparison.style.setProperty('--split', range.value + '%');
    range.setAttribute('aria-valuetext', range.value + '% до, ' + (100 - Number(range.value)) + '% после');
  };
  range.addEventListener('input', updateComparison);
  updateComparison();
});
const menuToggle = document.querySelector('.menu-toggle');
const mobileNav = document.querySelector('#mobile-nav');
function closeMenu() {
  mobileNav.hidden = true;
  menuToggle.setAttribute('aria-expanded', 'false');
  menuToggle.setAttribute('aria-label', 'Открыть меню');
}
menuToggle.addEventListener('click', () => {
  const open = menuToggle.getAttribute('aria-expanded') !== 'true';
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  mobileNav.hidden = !open;
});
mobileNav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape') closeMenu(); });
matchMedia('(min-width: 701px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
// Нативный dialog поддерживает Escape, управление фокусом и клавиатурную навигацию.
function openDialog(dialog) { dialog.showModal(); document.body.classList.add('modal-open'); }
document.querySelectorAll('dialog').forEach(dialog => {
  dialog.querySelector('.dialog-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => document.body.classList.remove('modal-open'));
  dialog.addEventListener('click', event => {
    const box = dialog.getBoundingClientRect();
    if (event.target === dialog && (event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom)) dialog.close();
  });
});
const lightbox = document.querySelector('#lightbox');
document.querySelectorAll('[data-image]').forEach(button => {
  button.addEventListener('click', () => {
    const img = document.querySelector('#lightbox-image');
    img.src = button.dataset.image;
    img.alt = button.querySelector('img').alt;
    document.querySelector('#lightbox-caption').textContent = button.dataset.caption;
    openDialog(lightbox);
  });
});
const requestDialog = document.querySelector('#request-dialog');
const requestText = document.querySelector('#request-text');
const status = document.querySelector('#copy-status');
const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studio.email) ? studio.email : '';
let subject = 'Запрос на уход за автомобилем';
function prepareRequest(text, title, mailSubject) {
  subject = mailSubject;
  requestText.value = text;
  document.querySelector('#request-heading').textContent = title;
  status.textContent = '';
  const emailLink = document.querySelector('#email-request');
  emailLink.hidden = !email;
  if (email) emailLink.href = 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(studio.name + ' — ' + subject) + '&body=' + encodeURIComponent(text);
  document.querySelector('#delivery-note').textContent = email
    ? 'Запрос ещё не отправлен. Кнопка почты откроет ваше приложение: проверьте текст и отправьте письмо самостоятельно.'
    : 'Контакт студии пока не подключён, запись не открыта. Можно скопировать, скачать или поделиться текстом запроса.';
  document.querySelector('#share-request').hidden = typeof navigator.share !== 'function';
  openDialog(requestDialog);
}
form.addEventListener('submit', event => {
  event.preventDefault();
  const result = calculate();
  if (!result.selected.length) {
    form.querySelector('[name="service"]').focus();
    status.textContent = '';
    return;
  }
  const model = form.elements.model.value.trim();
  const comment = form.elements.comment.value.trim();
  const lines = [studio.name + ' — предварительный запрос', 'Тип кузова: ' + result.car];
  if (model) lines.push('Автомобиль: ' + model);
  lines.push('', 'Выбранные услуги:', ...result.selected.filter(key => key !== 'wash' || !result.preparationIncluded).map(key => '• ' + services[key].name), '', 'Расчёт:', ...result.lines.map(line => line.label + ': ' + money(line.amount)), 'Итого ориентировочно: от ' + money(result.amount));
  if (comment) lines.push('', 'Состояние и пожелания: ' + comment);
  lines.push('', 'Плановая стоимость. Итог и срок — после осмотра мастером.', 'Это запрос на обсуждение, запись на дату ещё не подтверждена.');
  prepareRequest(lines.join('\n'), 'Ваш запрос готов', 'Запрос на уход за автомобилем');
});
requestText.addEventListener('input', () => {
  const link = document.querySelector('#email-request');
  if (email) link.href = 'mailto:' + encodeURIComponent(email) + '?subject=' + encodeURIComponent(studio.name + ' — ' + subject) + '&body=' + encodeURIComponent(requestText.value);
});
document.querySelector('#partner-request').addEventListener('click', () => {
  prepareRequest(studio.name + ' — предложение о сотрудничестве\n\nХочу обсудить участие в запуске студии на западе Москвы.\n\nМоя роль: мастер / владелец площадки / инвестор\nЧто готов предложить: \nОпыт и примеры работ: \nУдобный способ связи: \n\nУсловия сотрудничества предлагаю обсудить на встрече.', 'Предложение о сотрудничестве', 'Партнёрство');
});
document.querySelector('#copy-request').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(requestText.value);
    status.textContent = 'Запрос скопирован. Он ещё не отправлен.';
  } catch {
    requestText.focus();
    requestText.select();
    status.textContent = 'Выделили текст. Скопируйте его вручную через меню устройства или Ctrl+C / ⌘C.';
  }
});
document.querySelector('#download-request').addEventListener('click', () => {
  const url = URL.createObjectURL(new Blob(['\uFEFF' + requestText.value], { type: 'text/plain;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'APEX-Detail-request.txt';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  status.textContent = 'Файл подготовлен для скачивания. Запрос не отправлен.';
});
document.querySelector('#share-request').addEventListener('click', async () => {
  try {
    await navigator.share({ title: studio.name + ' — ' + subject, text: requestText.value });
    status.textContent = 'Текст передан выбранному приложению. Запись нужно подтвердить со студией.';
  } catch (error) {
    if (error.name !== 'AbortError') status.textContent = 'Поделиться не удалось. Скопируйте или скачайте запрос.';
  }
});
if (email) {
  document.querySelector('#request-note').textContent = 'Подготовьте запрос и отправьте его из своей почты. Окончательную цену и доступность даты подтверждает студия.';
  const a = document.createElement('a');
  a.href = 'mailto:' + encodeURIComponent(email);
  a.textContent = email;
  document.querySelector('#studio-contact-links').append(a);
}
if (/^\+?[0-9 ()-]{7,25}$/.test(studio.phone)) {
  const a = document.createElement('a');
  a.href = 'tel:' + studio.phone.replace(/[^+0-9]/g, '');
  a.textContent = studio.phone;
  document.querySelector('#studio-contact-links').append(a);
}
if (studio.address || studio.hours) {
  document.querySelector('#studio-contact-detail').textContent = [studio.address, studio.hours].filter(Boolean).join(' · ');
}
// Анимации появляются только после успешной инициализации наблюдателя.
if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => { if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); } });
  }, { threshold: 0.08 });
  document.documentElement.classList.add('js-motion');
  document.querySelectorAll('.reveal').forEach(element => observer.observe(element));
}
const progress = document.querySelector('.scroll-progress');
let scheduled = false;
function updateProgress() {
  const height = document.documentElement.scrollHeight - window.innerHeight;
  progress.style.width = (height > 0 ? window.scrollY / height * 100 : 0) + '%';
  scheduled = false;
}
window.addEventListener('scroll', () => { if (!scheduled) { scheduled = true; requestAnimationFrame(updateProgress); } }, { passive: true });
window.addEventListener('resize', updateProgress);
calculate();
updateProgress();

(function () {
  'use strict';

  // Всё берётся из index.html: часы из таблицы, услуги из прайса.
  var SLOT_MINUTES = 60; // шаг записи в минутах (можно поставить 30)
  var WEEKDAY_ACC = ['воскресенье', 'понедельник', 'вторник', 'среду', 'четверг', 'пятницу', 'субботу'];

  var rows = Array.prototype.slice.call(document.querySelectorAll('.hours tr'));
  function rowFor(day) {
    return rows.filter(function (r) { return Number(r.dataset.day) === day; })[0];
  }
  function toMin(t) { var p = t.split(':'); return Number(p[0]) * 60 + Number(p[1]); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(min) { return pad(Math.floor(min / 60)) + ':' + pad(min % 60); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }

  // Подсветка сегодняшнего дня и статус «открыто / закрыто»
  var now = new Date();
  var todayRow = rowFor(now.getDay());
  if (todayRow) todayRow.classList.add('today');

  var status = document.getElementById('status');
  function showStatus() {
    var nowMin = now.getHours() * 60 + now.getMinutes();
    var text = '';
    var open = false;
    for (var i = 0; i < 8 && !text; i++) {
      var d = (now.getDay() + i) % 7;
      var r = rowFor(d);
      if (!r || !r.dataset.open) continue;
      var o = toMin(r.dataset.open), c = toMin(r.dataset.close);
      if (i === 0 && nowMin >= o && nowMin < c) { text = 'Сейчас открыто, до ' + fmt(c); open = true; }
      else if (i === 0 && nowMin < o) text = 'Откроемся сегодня в ' + fmt(o);
      else if (i === 1) text = 'Откроемся завтра в ' + fmt(o);
      else if (i > 1) text = 'Откроемся ' + (d === 2 ? 'во ' : 'в ') + WEEKDAY_ACC[d] + ' в ' + fmt(o);
    }
    status.textContent = text || 'Часы работы указаны ниже';
    status.classList.toggle('is-open', open);
  }
  showStatus();

  // Форма записи
  var form = document.getElementById('form');
  var service = document.getElementById('service');
  var date = document.getElementById('date');
  var time = document.getElementById('time');
  var error = document.getElementById('error');
  var done = document.getElementById('done');

  // Услуги берём из прайса
  service.innerHTML = '<option value="">Выберите услугу</option>';
  document.querySelectorAll('.menu li').forEach(function (li) {
    var name = li.querySelector('b').textContent;
    var price = li.querySelector('.price').textContent;
    var opt = document.createElement('option');
    opt.value = name;
    opt.textContent = name + ', ' + price;
    service.appendChild(opt);
  });

  date.min = isoDate(now);

  // Свободное время зависит от выбранного дня
  function fillTimes() {
    time.innerHTML = '';
    if (!date.value) { time.innerHTML = '<option value="">Сначала выберите дату</option>'; return; }
    var parts = date.value.split('-');
    var chosen = new Date(parts[0], parts[1] - 1, parts[2]);
    var r = rowFor(chosen.getDay());
    var slots = [];
    if (r && r.dataset.open) {
      var o = toMin(r.dataset.open), c = toMin(r.dataset.close);
      var isToday = isoDate(chosen) === isoDate(now);
      var nowMin = now.getHours() * 60 + now.getMinutes();
      for (var m = o; m + SLOT_MINUTES <= c; m += SLOT_MINUTES) {
        if (!isToday || m > nowMin) slots.push(m);
      }
    }
    if (!slots.length) {
      time.innerHTML = '<option value="">В этот день записи нет, выберите другой</option>';
      return;
    }
    time.innerHTML = '<option value="">Выберите время</option>' +
      slots.map(function (m) { return '<option value="' + fmt(m) + '">' + fmt(m) + '</option>'; }).join('');
  }
  date.addEventListener('change', fillTimes);

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var f = form.elements;
    var phoneDigits = f.phone.value.replace(/\D/g, '');
    var msg = '';
    if (!f.name.value.trim()) msg = 'Укажите имя.';
    else if (phoneDigits.length < 10) msg = 'Проверьте телефон: нужно минимум 10 цифр.';
    else if (!f.service.value) msg = 'Выберите услугу.';
    else if (!f.date.value) msg = 'Выберите дату.';
    else if (!f.time.value) msg = 'Выберите время.';
    error.hidden = !msg;
    error.textContent = msg;
    if (msg) return;

    var p = f.date.value.split('-');
    document.getElementById('summary').textContent =
      f.name.value.trim() + ', ждём вас: ' + p[2] + '.' + p[1] + '.' + p[0] + ' в ' + f.time.value +
      '. Услуга: ' + f.service.value + '. Мы позвоним по номеру ' + f.phone.value.trim() + ', чтобы подтвердить запись.';
    form.hidden = true;
    done.hidden = false;
  });

  document.getElementById('again').addEventListener('click', function () {
    form.reset();
    fillTimes();
    done.hidden = true;
    form.hidden = false;
  });

  document.getElementById('year').textContent = now.getFullYear();
})();

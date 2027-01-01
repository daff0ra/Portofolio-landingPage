(function () {
  // Dateline: today's date, the way a paper prints it.
  var now = new Date();
  var today = document.querySelector('[data-today]');
  if (today) {
    today.textContent = 'Jakarta, ' + now.toLocaleDateString('en-US', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Jakarta'
    });
  }
  var year = document.querySelector('[data-year]');
  if (year) year.textContent = now.getFullYear();

  // Letters: there is no backend, so the form hands the letter to the reader's email app.
  var form = document.getElementById('letter-form');
  if (!form) return;
  var msg = document.getElementById('f-msg');
  var error = document.getElementById('f-msg-error');

  function setInvalid(on) {
    msg.parentElement.classList.toggle('is-invalid', on);
    msg.setAttribute('aria-invalid', on ? 'true' : 'false');
    error.hidden = !on;
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (msg.value.trim() === '') {
      setInvalid(true);
      msg.focus();
      return;
    }
    var topic = form.querySelector('input[name="topic"]:checked').value;
    var name = document.getElementById('f-name').value.trim();
    var subject = topic + (name ? ', from ' + name : '');
    var body = msg.value.trim() + (name ? '\n\n' + name : '');
    window.location.href = 'mailto:' + form.dataset.to +
      '?subject=' + encodeURIComponent(subject) +
      '&body=' + encodeURIComponent(body);
  });

  msg.addEventListener('input', function () {
    if (msg.value.trim() !== '') setInvalid(false);
  });
})();

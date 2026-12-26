/* Contact form: sends in the background so visitors stay on the page.
   Without JavaScript the form still submits normally through Web3Forms. */
(function () {
  var form = document.getElementById('contact-form');
  if (!form || !window.fetch) return;
  var EMAIL = 'hello@lovelockadvertising.com';
  var button = form.querySelector('.contact-form__send');
  var error = form.querySelector('.contact-form__error');
  var done = document.querySelector('.contact-form__done');
  var contact = form.elements.contact;
  form.noValidate = true;

  function isEmail(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }
  function isPhone(v) { return /^[\d\s()+.-]+$/.test(v) && v.replace(/\D/g, '').length >= 8; }

  function showError(text, field) {
    error.textContent = text; error.hidden = false;
    if (field) { field.setAttribute('aria-invalid', 'true'); field.focus(); }
  }

  // If sending fails, offer an email with their message already in it
  function showFailure() {
    showError('Sorry, that didn\u2019t send. ');
    var link = document.createElement('a');
    link.href = 'mailto:' + EMAIL + '?subject=' + encodeURIComponent('Website enquiry') +
      '&body=' + encodeURIComponent(form.elements.message.value + '\n\n' + form.elements.name.value + '\n' + contact.value);
    link.textContent = 'Email it to us instead';
    error.appendChild(link);
  }

  form.addEventListener('input', function (e) { e.target.removeAttribute('aria-invalid'); error.hidden = true; });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (button.disabled) return;
    error.hidden = true;
    var who = contact.value.trim();
    if (!form.elements.name.value.trim()) return showError('Please add your name.', form.elements.name);
    if (!isEmail(who) && !isPhone(who)) return showError('Please check your email or phone number so we can reply.', contact);
    if (!form.elements.message.value.trim()) return showError('Please add a short message.', form.elements.message);

    var data = {};
    new FormData(form).forEach(function (value, key) { data[key] = value; });
    data.subject = 'New website enquiry from ' + data.name.trim();
    if (isEmail(who)) data.email = who; // lets you hit Reply in your inbox

    button.disabled = true; button.textContent = 'Sending\u2026';
    fetch(form.action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(data)
    }).then(function (res) {
      return res.json().then(function (json) { if (!res.ok || !json.success) throw new Error('not sent'); });
    }).then(function () {
      form.hidden = true; done.hidden = false; done.focus();
      if (window.gtag) window.gtag('event', 'generate_lead', { method: 'contact_form' });
    }).catch(showFailure).then(function () {
      button.disabled = false; button.textContent = 'Send message';
    });
  });
})();

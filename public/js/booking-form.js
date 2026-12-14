import { ApiError, createBooking } from './api.js';
import { escapeHtml, formatMonth, isValidEmail, normalizeMalaysianPhone } from './format.js';

export function mountBookingForm(container, academy, callbacks) {
  container.innerHTML = `
    <section class="booking-form-section" aria-labelledby="booking-form-title">
      <h2 id="booking-form-title" class="section-title">Reserve a monthly slot</h2>
      <p id="selected-month-label" class="selected-month-label"></p>
      <form id="booking-form" autocomplete="off" novalidate>
        <fieldset id="booking-fields">
          <div class="form-field">
            <label for="student_name">Student name</label>
            <input id="student_name" name="student_name" type="text" maxlength="120" autocomplete="off" required>
            <span id="error-student_name" class="field-error" aria-live="polite"></span>
          </div>
          <div class="form-field">
            <label for="phone">Malaysian mobile number</label>
            <input id="phone" name="phone" type="tel" inputmode="tel" maxlength="20" autocomplete="off" placeholder="+6012 000 0000" required>
            <span id="error-phone" class="field-error" aria-live="polite"></span>
          </div>
          <div class="form-field">
            <label for="email">Email</label>
            <input id="email" name="email" type="email" maxlength="320" autocomplete="off" required>
            <span id="error-email" class="field-error" aria-live="polite"></span>
          </div>
          <div class="form-field">
            <label for="license_type">Licence type</label>
            <select id="license_type" name="license_type" required>
              ${academy.license_types.map((type) => `<option value="${escapeHtml(type)}">${escapeHtml(type)}</option>`).join('')}
            </select>
            <span id="error-license_type" class="field-error" aria-live="polite"></span>
          </div>
          <div class="form-field">
            <span class="field-label">Transmission</span>
            <div class="transmission-control" role="radiogroup" aria-label="Transmission">
              <label><input type="radio" name="transmission" value="AUTO" checked><span>Automatic</span></label>
              <label><input type="radio" name="transmission" value="MANUAL"><span>Manual</span></label>
            </div>
          </div>
        </fieldset>
        <div id="booking-warning" class="booking-warning" role="alert" hidden></div>
        <div class="booking-submit-wrap">
          <p class="booking-helper">This reserves a monthly slot. No payment is taken in this prototype.</p>
          <button id="booking-submit" class="booking-submit" type="submit">Reserve slot — no payment</button>
        </div>
      </form>
    </section>
  `;

  const form = container.querySelector('#booking-form');
  const fieldset = container.querySelector('#booking-fields');
  const submitButton = container.querySelector('#booking-submit');
  const selectedLabel = container.querySelector('#selected-month-label');
  const warning = container.querySelector('#booking-warning');
  let submitting = false;

  function selectedMonth() {
    return callbacks.getSelectedMonth();
  }

  function update() {
    const month = selectedMonth();
    const enabled = Boolean(month) && !submitting;
    fieldset.disabled = !enabled;
    submitButton.disabled = !enabled;
    submitButton.textContent = submitting ? 'Reserving…' : 'Reserve slot — no payment';
    selectedLabel.textContent = month
      ? `Booking for ${formatMonth(month)}`
      : 'Choose an available month above to enable the form.';
  }

  function setError(name, message) {
    const field = form.elements.namedItem(name);
    const error = container.querySelector(`#error-${name}`);
    if (error) error.textContent = message;
    if (field instanceof HTMLElement) field.setAttribute('aria-invalid', String(Boolean(message)));
  }

  function validateField(name) {
    const field = form.elements.namedItem(name);
    const value = typeof field?.value === 'string' ? field.value.trim() : '';
    let message = '';

    if (name === 'student_name' && value.length < 2) message = 'Enter the synthetic student name.';
    if (name === 'phone' && !normalizeMalaysianPhone(value)) message = 'Enter a valid Malaysian mobile number.';
    if (name === 'email' && !isValidEmail(value)) message = 'Enter a valid email address.';
    if (name === 'license_type' && !academy.license_types.includes(value)) message = 'Choose a licence offered by this academy.';

    setError(name, message);
    return message === '';
  }

  for (const name of ['student_name', 'phone', 'email', 'license_type']) {
    const field = form.elements.namedItem(name);
    field?.addEventListener('blur', () => validateField(name));
    field?.addEventListener('input', () => setError(name, ''));
    field?.addEventListener('change', () => setError(name, ''));
  }

  form.addEventListener('input', () => {
    warning.hidden = true;
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submitting || !selectedMonth()) return;

    const valid = ['student_name', 'phone', 'email', 'license_type']
      .map(validateField)
      .every(Boolean);
    if (!valid) {
      form.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }

    const data = new FormData(form);
    submitting = true;
    warning.hidden = true;
    update();

    const details = {
      academy_id: academy.id,
      month: selectedMonth(),
      student_name: String(data.get('student_name')).trim(),
      phone: normalizeMalaysianPhone(data.get('phone')),
      email: String(data.get('email')).trim().toLowerCase(),
      license_type: data.get('license_type'),
      transmission: data.get('transmission'),
    };

    let completed = false;
    try {
      const booking = await createBooking(details);
      completed = true;
      window.location.assign(`/booking/${encodeURIComponent(booking.id)}`);
      return;
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        warning.textContent = error.code === 'MONTH_FULL'
          ? 'That month just filled up — pick another month'
          : error.code === 'LICENSE_NOT_OFFERED'
            ? 'That licence is not offered by this academy.'
            : 'That month is not open — pick another month';
        warning.hidden = false;
        try {
          await callbacks.refreshAvailability();
        } catch {
          warning.textContent = 'Availability changed. Reload the page and try again.';
        }
      } else {
        warning.textContent = 'Unable to reserve this slot. Check the local server and try again.';
        warning.hidden = false;
      }
    } finally {
      if (!completed) {
        submitting = false;
        update();
      }
    }
  });

  update();
  return update;
}

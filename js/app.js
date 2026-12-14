const SUPABASE_URL = 'https://yikvcmxyjdzelfopteah.supabase.co';
const SUPABASE_KEY = 'sb_publishable_MMSb1wy0sSzsvKIPBhjKsQ_jb2-aCf8';

const welcome = document.querySelector('#welcome');
const profile = document.querySelector('#profile');
const id = new URLSearchParams(location.search).get('id');
const editor = document.querySelector('#editor');
const form = document.querySelector('#owner-form');
const pin = document.querySelector('#pin');
const save = document.querySelector('#save');
const closeEditor = document.querySelector('#close');
const saveError = document.querySelector('#save-error');
const confirmation = document.querySelector('#confirmation');

async function rpc(name, params) {
  const response = await fetch(`${SUPABASE_URL}/rest/v1/rpc/${name}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'apikey': SUPABASE_KEY },
    body: JSON.stringify(params)
  });
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

function showMessage(title, message) {
  welcome.querySelector('h1').textContent = title;
  welcome.querySelector('p').textContent = message;
}

function setPhone(selector, number) {
  document.querySelector(selector).href = 'tel:' + number.replace(/[^+0-9]/g, '');
}

function whatsappLink(pet, message) {
  return `https://wa.me/${pet.whatsapp}?text=${encodeURIComponent(message)}`;
}

function shareLocation(pet) {
  const button = document.querySelector('#locate');
  const label = button.querySelector('span');
  const original = label.textContent;
  button.disabled = true;
  label.textContent = 'Buscando tu ubicación…';

  function openChat(url) {
    button.disabled = false;
    label.textContent = original;
    location.assign(url);
  }

  function fallback() {
    alert('No se pudo obtener tu ubicación. Se abrirá WhatsApp sin compartirla.');
    openChat(document.querySelector('#chat').href);
  }

  try {
    if (!navigator.geolocation) return fallback();
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      const map = `https://maps.google.com/?q=${coords.latitude},${coords.longitude}`;
      openChat(whatsappLink(pet, `Hola, encontré a ${pet.nombre}. Esta es mi ubicación actual: ${map}`));
    }, fallback, { timeout: 12000, enableHighAccuracy: true });
  } catch {
    fallback();
  }
}

function renderProfile(pet) {
  const photo = profile.querySelector('img');
  photo.onerror = () => { photo.hidden = true; };
  photo.alt = 'Foto de ' + pet.nombre;
  photo.hidden = !pet.foto;
  if (pet.foto) photo.src = pet.foto;
  else photo.removeAttribute('src');

  const lost = pet.estado_perdido === true;
  profile.querySelector('.lost').hidden = !lost;
  const reward = document.querySelector('#reward');
  reward.textContent = lost ? (pet.mensaje_recompensa ?? '').trim() : '';
  reward.hidden = !reward.textContent;
  profile.querySelector('h1').textContent = pet.nombre;
  document.querySelector('#description').textContent = [pet.raza, pet.especie, pet.edad].join(' · ');
  document.querySelector('#owner').textContent = 'Contactar a ' + pet.dueno_nombre;
  setPhone('#call', pet.telefono);
  document.querySelector('#chat').href = whatsappLink(pet,
    `Hola, acabo de encontrar a ${pet.nombre} escaneando su placa inteligente.`);
  document.querySelector('#locate').onclick = () => shareLocation(pet);

  for (const field of ['alergias', 'dieta', 'notas_medicas', 'comportamiento']) {
    document.getElementById(field).textContent = pet[field];
  }
  setPhone('#vet', pet.veterinario_telefono);
  document.querySelector('#clinic-name').textContent = pet.veterinario_nombre;
  document.querySelector('#edit').onclick = () => openEditor(pet);
  document.title = pet.nombre + ' · PawTag';
  welcome.hidden = true;
  profile.hidden = false;
}

function openEditor(pet) {
  confirmation.hidden = true;
  saveError.textContent = '';
  pin.value = '';
  for (const field of form.querySelectorAll('[name]')) {
    if (field.type === 'checkbox') field.checked = pet[field.name] === true;
    else field.value = pet[field.name] ?? '';
  }
  editor.showModal();
  form.querySelector('.fields').scrollTop = 0;
}

closeEditor.onclick = () => editor.close();
editor.addEventListener('cancel', event => {
  if (save.disabled) event.preventDefault();
});
editor.addEventListener('close', () => { pin.value = ''; });

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (save.disabled) return;
  const datos = Object.fromEntries(new FormData(form));
  datos.estado_perdido = form.elements.estado_perdido.checked;
  datos.whatsapp = datos.whatsapp.replace(/[+\s]/g, '');

  saveError.textContent = '';
  save.disabled = closeEditor.disabled = true;
  form.querySelector('.fields').inert = true;
  save.textContent = 'Guardando…';
  try {
    const updated = await rpc('actualizar_mascota', {
      p_id: id, p_pin: pin.value, p_datos: datos
    });
    if (updated === false) {
      saveError.textContent = 'PIN incorrecto. Verifica tus 4 dígitos e intenta de nuevo.';
      pin.value = '';
      return;
    }
    if (updated !== true) throw new Error('Respuesta inesperada');
    editor.close();
    profile.hidden = true;
    welcome.hidden = false;
    confirmation.hidden = false;
    window.scrollTo(0, 0);
    await loadProfile();
  } catch {
    saveError.textContent = 'No se pudieron guardar los cambios. Comprueba tu conexión e intenta de nuevo.';
  } finally {
    save.disabled = closeEditor.disabled = false;
    form.querySelector('.fields').inert = false;
    save.textContent = 'Guardar cambios';
    if (editor.open && !pin.value) pin.focus();
  }
});

function showTagError() {
  showMessage('Placa no registrada o enlace inválido', 'Vuelve a escanear la placa o comprueba el enlace.');
}

async function loadProfile() {
  if (id === null) return;
  if (!/^[a-z0-9]{8,32}$/.test(id)) return showTagError();

  showMessage('Cargando perfil…', '');
  try {
    const result = await rpc('obtener_mascota', { p_id: id });
    const pet = Array.isArray(result) ? result[0] : result;
    if (!pet?.nombre) return showTagError();
    renderProfile(pet);
  } catch {
    showTagError();
  }
}

loadProfile();

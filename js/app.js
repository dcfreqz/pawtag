const welcome = document.querySelector('#welcome');
const profile = document.querySelector('#profile');
const id = new URLSearchParams(location.search).get('id');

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
  photo.src = pet.foto;

  profile.querySelector('.lost').hidden = pet.estado_perdido !== true;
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
  document.title = pet.nombre + ' · PawTag';
  welcome.hidden = true;
  profile.hidden = false;
}

function showTagError() {
  showMessage('Placa no registrada o enlace inválido', 'Vuelve a escanear la placa o comprueba el enlace.');
}

async function loadProfile() {
  if (id === null) return;
  if (!/^[a-z0-9]{8,32}$/.test(id)) return showTagError();

  showMessage('Cargando perfil…', '');
  try {
    const response = await fetch(`data/${id}.json`, { cache: 'no-store' });
    if (!response.ok) return showTagError();
    renderProfile(await response.json());
  } catch {
    showTagError();
  }
}

loadProfile();

// ── Cache ──────────────────────────────────────────────────────────────────
const cache = {};

async function fetchPokemon(query) {
  const key = String(query).toLowerCase().trim();
  if (cache[key]) return cache[key];
  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${key}`);
  if (!res.ok) throw new Error(`Couldn't find "${key}" (${res.status}) 😢`);
  const data = await res.json();
  cache[key] = data;
  return data;
}

// ── State ──────────────────────────────────────────────────────────────────
let currentPokemon = null;
let team = [];

// ── DOM References ─────────────────────────────────────────────────────────
const input       = document.getElementById('pokemon-input');
const searchBtn   = document.getElementById('search-btn');
const statusMsg   = document.getElementById('status-msg');
const preview     = document.getElementById('pokemon-preview');
const img         = document.getElementById('pokemon-img');
const nameEl      = document.getElementById('pokemon-name');
const idEl        = document.getElementById('pokemon-id');
const typeBadges  = document.getElementById('type-badges');
const audio       = document.getElementById('pokemon-audio');
const playCryBtn  = document.getElementById('play-cry-btn');
const moveSelects = [1, 2, 3, 4].map(n => document.getElementById(`move-${n}`));
const addTeamBtn  = document.getElementById('add-team-btn');
const teamSection = document.getElementById('team-section');
const teamList    = document.getElementById('team-list');

// ── Status Helpers ─────────────────────────────────────────────────────────
function showStatus(msg, type = 'loading') {
  statusMsg.textContent = msg;
  statusMsg.className = type;
  statusMsg.style.display = 'block';
}

function hideStatus() {
  statusMsg.style.display = 'none';
}

// ── Search ─────────────────────────────────────────────────────────────────
async function handleSearch() {
  const q = input.value.trim();
  if (!q) {
    showStatus('Please enter a name or ID~ 🌸', 'error');
    return;
  }

  searchBtn.disabled = true;
  showStatus(`Looking up "${q}"… ✨`, 'loading');
  preview.style.display = 'none';

  try {
    const data = await fetchPokemon(q);
    renderPreview(data);
    hideStatus();
    preview.style.display = 'block';
  } catch (e) {
    showStatus(e.message, 'error');
  } finally {
    searchBtn.disabled = false;
  }
}

// ── Render Preview ─────────────────────────────────────────────────────────
function renderPreview(data) {
  currentPokemon = data;

  // Image — prefer official artwork, fall back to sprite
  const artwork = data.sprites?.other?.['official-artwork']?.front_default
               || data.sprites?.front_default || '';
  img.src = artwork;
  img.alt = data.name;

  // Name and ID
  nameEl.textContent = data.name;
  idEl.textContent   = `#${String(data.id).padStart(3, '0')}`;

  // Type badges
  typeBadges.innerHTML = '';
  data.types.forEach(t => {
    const badge = document.createElement('span');
    badge.className = `type-badge type-${t.type.name}`;
    badge.textContent = t.type.name;
    typeBadges.appendChild(badge);
  });

  // Cry audio
  const cryUrl = data.cries?.latest || data.cries?.legacy || null;
  if (cryUrl) {
    audio.src = cryUrl;
    playCryBtn.style.display = '';
  } else {
    audio.src = '';
    playCryBtn.style.display = 'none';
  }

  // Populate all 4 move dropdowns
  const moves = data.moves.map(m => m.move.name).sort();
  moveSelects.forEach((sel, i) => {
    sel.innerHTML = '';
    moves.forEach(moveName => {
      const opt = document.createElement('option');
      opt.value = moveName;
      opt.textContent = moveName.replace(/-/g, ' ');
      sel.appendChild(opt);
    });
    // Default each dropdown to a different move
    if (moves[i]) sel.value = moves[i];
  });
}

// ── Play Cry ───────────────────────────────────────────────────────────────
playCryBtn.addEventListener('click', () => {
  if (audio.src) {
    audio.currentTime = 0;
    audio.play();
  }
});

// ── Add to Team ────────────────────────────────────────────────────────────
addTeamBtn.addEventListener('click', () => {
  if (!currentPokemon) return;

  if (team.length >= 6) {
    showStatus('Your team is full! Max 6 Pokémon 🌸', 'error');
    setTimeout(hideStatus, 3000);
    return;
  }

  team.push({
    name:  currentPokemon.name,
    img:   currentPokemon.sprites?.front_default
        || currentPokemon.sprites?.other?.['official-artwork']?.front_default || '',
    moves: moveSelects.map(s => s.value),
    uid:   Date.now()
  });

  renderTeam();
});

// ── Render Team ────────────────────────────────────────────────────────────
function renderTeam() {
  teamList.innerHTML = '';

  team.forEach(member => {
    const card = document.createElement('div');
    card.className = 'team-card';
    card.innerHTML = `
      <img class="team-sprite" src="${member.img}" alt="${member.name}"/>
      <div class="team-info">
        <div class="team-poke-name">${member.name}</div>
        <div class="team-moves">
          ${member.moves.map(mv => `<span>${mv.replace(/-/g, ' ')}</span>`).join('')}
        </div>
      </div>
      <button class="remove-btn" data-uid="${member.uid}">✕</button>
    `;
    teamList.appendChild(card);
  });

  teamSection.style.display = team.length ? 'block' : 'none';

  // Attach remove listeners
  teamList.querySelectorAll('.remove-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      team = team.filter(m => m.uid !== Number(btn.dataset.uid));
      renderTeam();
    });
  });
}

// ── Event Listeners ────────────────────────────────────────────────────────
searchBtn.addEventListener('click', handleSearch);
input.addEventListener('keydown', e => {
  if (e.key === 'Enter') handleSearch();
});
const R = 11;
const W = R * 2 + 1;
const H = R * 2 + 1;
const CX = R;
const CY = R;
const ASPECT = 0.48;

const RING_CHARS = [".", "·", "°", "o", "O", "0", "o", "°", "·"];
const DOT_CHARS = [".", "·", "·", ".", " ", " ", " ", "·", ".", " "];
const SPACE = " ";

const art = document.getElementById("ascii-art");
const label = document.getElementById("label");

let waves = [];
let glitchTimer = null;

function buildCells() {
  const ring = [];
  const inner = [];

  for (let row = 0; row < H; row++) {
    for (let col = 0; col < W; col++) {
      const dx = col - CX;
      const dy = (row - CY) / ASPECT;
      const dist = Math.sqrt(dx * dx + dy * dy);

      if (Math.abs(dist - R) < 0.82) {
        ring.push({ row, col, dist });
      } else if (dist < R - 0.82) {
        inner.push({ row, col, dist });
      }
    }
  }

  return { ring, inner };
}

const { ring: ringCells, inner: innerCells } = buildCells();

const innerBase = innerCells.map(({ row, col, dist }) => {
  const seed = (row * 31 + col * 17 + row * col) % DOT_CHARS.length;

  return {
    row,
    col,
    dist,
    base: seed < 5 ? DOT_CHARS[seed] : SPACE
  };
});

function getWaveEnvelope(wave, timestamp, distance, width) {
  const age = (timestamp - wave.born) / 1000;
  const front = age * (R / 0.55);
  const radialDistance = Math.abs(distance - front);

  return Math.max(0, 1 - radialDistance / width) * Math.exp(-age * 1.1);
}

function renderRing(grid, timestamp) {
  for (const { row, col, dist } of ringCells) {
    let charIndex = 0;

    for (const wave of waves) {
      const envelope = getWaveEnvelope(wave, timestamp, dist, 2.5);
      const waveCharIndex = Math.round(envelope * (RING_CHARS.length - 1));
      charIndex = Math.max(charIndex, waveCharIndex);
    }

    grid[row][col] = RING_CHARS[charIndex];
  }
}

function renderInnerDots(grid, timestamp) {
  const safeRowStart = CY - 2;
  const safeRowEnd = CY + 2;
  const safeColStart = CX - 5;
  const safeColEnd = CX + 5;

  for (const { row, col, dist, base } of innerBase) {
    if (base === SPACE) {
      continue;
    }

    if (row >= safeRowStart && row <= safeRowEnd && col >= safeColStart && col <= safeColEnd) {
      continue;
    }

    let char = base;

    for (const wave of waves) {
      const envelope = getWaveEnvelope(wave, timestamp, dist, 2.0);

      if (envelope > 0.35) {
        char = "°";
        break;
      }

      if (envelope > 0.15) {
        char = "·";
        break;
      }
    }

    grid[row][col] = char;
  }
}

function render(timestamp) {
  const grid = Array.from({ length: H }, () => Array(W).fill(SPACE));
  waves = waves.filter((wave) => timestamp - wave.born < 2200);

  renderRing(grid, timestamp);
  renderInnerDots(grid, timestamp);

  return grid.map((row) => row.join("")).join("\n");
}

function loop(timestamp) {
  art.textContent = render(timestamp);
  requestAnimationFrame(loop);
}

function triggerGlitch() {
  label.classList.remove("glitch");
  void label.offsetWidth;
  label.classList.add("glitch");

  clearTimeout(glitchTimer);
  glitchTimer = setTimeout(() => label.classList.remove("glitch"), 1000);
}

function handleRandomClick(event) {
  event.stopPropagation();
  window.generateNewPatch();
  waves.push({ born: performance.now() });
  triggerGlitch();
}

label.addEventListener("click", handleRandomClick);
requestAnimationFrame(loop);

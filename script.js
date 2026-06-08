let audioCtx = null;
let mainDelay = null;
let isPlaying = false;
let nextNoteTime = 0;
let currentStep = 0;

let currentScale = [];
let currentScaleName = "";
let currentBPM = 120;
let activeTracks = [];

const SCALES = {
    "Major": [0, 2, 4, 5, 7, 9, 11],
    "Minor": [0, 2, 3, 5, 7, 8, 10],
    "Acid (Phrygian Dominant)": [0, 1, 4, 5, 7, 8, 10],
    "Blues": [0, 3, 5, 6, 7, 10],
    "Pentatonic Major": [0, 2, 4, 7, 9],
    "Pentatonic Minor": [0, 3, 5, 7, 10],
    "Dorian": [0, 2, 3, 5, 7, 9, 10],
    "Hirajoshi": [0, 2, 3, 7, 8],
    "Whole Tone": [0, 2, 4, 6, 8, 10]
};

const ENGINES = ["Subtractive", "FM", "Acid 303", "Noise Perc", "Karplus-Strong", "Supersaw", "Additive"];
const ROOT_NOTES = [36, 38, 40, 41, 43, 45, 47, 48];
const TOTAL_STEPS = 16;

const display = document.getElementById("display");
const randomizeButton = document.getElementById("rndButton");

function randomItem(items) {
    return items[Math.floor(Math.random() * items.length)];
}

function randomInteger(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
}

function midiToFreq(note) {
    return 440 * Math.pow(2, (note - 69) / 12);
}

function generateEuclidean(hits, steps) {
    return Array.from({ length: steps }, (_, step) => {
        const current = Math.floor((step * hits) / steps);
        const previous = Math.floor(((step - 1) * hits) / steps);
        return current !== previous ? 1 : 0;
    });
}

function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
        mainDelay = audioCtx.createDelay();
        mainDelay.delayTime.value = 0.333;

        const delayGain = audioCtx.createGain();
        delayGain.gain.value = 0.35;

        mainDelay.connect(delayGain);
        delayGain.connect(mainDelay);
        mainDelay.connect(audioCtx.destination);
    }

    if (audioCtx.state === "suspended") {
        audioCtx.resume();
    }
}

function triggerSubtractive(freq, duration, time, params, outputGain) {
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();

    osc.type = params.wave || "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(freq * 4, time);
    filter.frequency.exponentialRampToValueAtTime(freq * 0.5, time + duration);

    osc.connect(filter);
    filter.connect(outputGain);
    osc.start(time);
    osc.stop(time + duration);
}

function triggerFm(freq, duration, time, params, outputGain) {
    const carrier = audioCtx.createOscillator();
    const modulator = audioCtx.createOscillator();
    const modGain = audioCtx.createGain();

    carrier.frequency.setValueAtTime(freq, time);
    modulator.frequency.setValueAtTime(freq * (params.fmMult || 2), time);
    modGain.gain.setValueAtTime(freq * (params.fmIndex || 5), time);
    modGain.gain.exponentialRampToValueAtTime(0.01, time + duration);

    modulator.connect(modGain);
    modGain.connect(carrier.frequency);
    carrier.connect(outputGain);

    carrier.start(time);
    modulator.start(time);
    carrier.stop(time + duration);
    modulator.stop(time + duration);
}

function triggerAcid(freq, duration, time, outputGain) {
    const osc = audioCtx.createOscillator();
    const filter = audioCtx.createBiquadFilter();

    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(freq, time);

    filter.type = "lowpass";
    filter.Q.value = 15;
    filter.frequency.setValueAtTime(freq * 8, time);
    filter.frequency.exponentialRampToValueAtTime(100, time + duration * 0.8);

    osc.connect(filter);
    filter.connect(outputGain);
    osc.start(time);
    osc.stop(time + duration);
}

function triggerNoise(duration, time, params, outputGain) {
    const bufferSize = audioCtx.sampleRate * duration;
    const buffer = audioCtx.createBuffer(1, bufferSize, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);

    for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
    }

    const noise = audioCtx.createBufferSource();
    const filter = audioCtx.createBiquadFilter();

    noise.buffer = buffer;
    filter.type = params.noiseFilter || "bandpass";
    filter.frequency.setValueAtTime(params.noiseFilter === "highpass" ? 7000 : 1200, time);

    noise.connect(filter);
    filter.connect(outputGain);
    noise.start(time);
    noise.stop(time + duration);
}

function triggerKarplusStrong(freq, time, outputGain) {
    const osc = audioCtx.createOscillator();
    const delay = audioCtx.createDelay();
    const feedback = audioCtx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, time);
    delay.delayTime.value = 1 / freq;
    feedback.gain.value = 0.98;

    osc.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(outputGain);

    osc.start(time);
    osc.stop(time + 0.02);
}

function triggerSupersaw(freq, duration, time, outputGain) {
    for (let i = 0; i < 3; i++) {
        const osc = audioCtx.createOscillator();
        osc.type = "sawtooth";
        osc.frequency.setValueAtTime(freq, time);
        osc.detune.setValueAtTime((i - 1) * 15, time);
        osc.connect(outputGain);
        osc.start(time);
        osc.stop(time + duration);
    }
}

function triggerAdditive(freq, duration, time, outputGain) {
    [1, 2, 3, 4].forEach((harmonic, index) => {
        const osc = audioCtx.createOscillator();
        const partialGain = audioCtx.createGain();

        osc.type = "sine";
        osc.frequency.setValueAtTime(freq * harmonic, time);
        partialGain.gain.setValueAtTime((1 / (index + 1)) * 0.5, time);

        osc.connect(partialGain);
        partialGain.connect(outputGain);
        osc.start(time);
        osc.stop(time + duration);
    });
}

function triggerSynthEngine(engineType, freq, duration, time, params) {
    const outputGain = audioCtx.createGain();
    outputGain.gain.setValueAtTime(0, time);
    outputGain.gain.linearRampToValueAtTime(params.volume * 0.25, time + 0.01);
    outputGain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
    outputGain.connect(audioCtx.destination);

    if (Math.random() > 0.3) {
        outputGain.connect(mainDelay);
    }

    switch (engineType) {
        case "Subtractive":
            triggerSubtractive(freq, duration, time, params, outputGain);
            break;
        case "FM":
            triggerFm(freq, duration, time, params, outputGain);
            break;
        case "Acid 303":
            triggerAcid(freq, duration, time, outputGain);
            break;
        case "Noise Perc":
            triggerNoise(duration, time, params, outputGain);
            break;
        case "Karplus-Strong":
            triggerKarplusStrong(freq, time, outputGain);
            break;
        case "Supersaw":
            triggerSupersaw(freq, duration, time, outputGain);
            break;
        case "Additive":
            triggerAdditive(freq, duration, time, outputGain);
            break;
    }
}

function createTrack(index, rootNote) {
    const hits = randomInteger(2, TOTAL_STEPS - 2);
    const engineType = randomItem(ENGINES);

    return {
        engineType,
        hits,
        pattern: generateEuclidean(hits, TOTAL_STEPS),
        volume: Math.random() * 0.4 + 0.4,
        octaveOffset: index === 0 ? -1 : index === 1 ? 1 : randomInteger(0, 2),
        wave: randomItem(["sawtooth", "square", "triangle"]),
        fmMult: randomInteger(1, 4),
        fmIndex: Math.random() * 10 + 2,
        noiseFilter: randomItem(["bandpass", "highpass", "lowpass"]),
        noteSelection: Array.from({ length: 4 }, () => randomItem(currentScale) + rootNote)
    };
}

function renderPatchInfo(rootNote) {
    const trackRows = activeTracks.map((track, index) => `
        <div class="track-info">
            Track ${index + 1}: <span>${track.engineType}</span> | Seq: ${track.hits}/${TOTAL_STEPS} pulses
        </div>
    `).join("");

    display.innerHTML = `
        <div class="meta-info">
            <strong>BPM:</strong> ${currentBPM} &nbsp;&nbsp;|&nbsp;&nbsp;
            <strong>Scale:</strong> ${currentScaleName} (Root MIDI: ${rootNote})
        </div>
        ${trackRows}
    `;
}

function generateNewPatch() {
    initAudio();

    currentBPM = randomInteger(85, 140);
    currentScaleName = randomItem(Object.keys(SCALES));
    currentScale = SCALES[currentScaleName];

    const rootNote = randomItem(ROOT_NOTES);
    const numTracks = randomInteger(2, 4);

    mainDelay.delayTime.value = (60 / currentBPM) * 0.75;
    activeTracks = Array.from({ length: numTracks }, (_, index) => createTrack(index, rootNote));

    renderPatchInfo(rootNote);

    if (!isPlaying) {
        isPlaying = true;
        nextNoteTime = audioCtx.currentTime;
        currentStep = 0;
        scheduler();
    }
}

function scheduler() {
    while (nextNoteTime < audioCtx.currentTime + 0.1) {
        scheduleNextStep(currentStep, nextNoteTime);
        advanceStep();
    }

    setTimeout(scheduler, 25);
}

function advanceStep() {
    const secondsPerStep = 60 / currentBPM / 4;
    nextNoteTime += secondsPerStep;
    currentStep = (currentStep + 1) % TOTAL_STEPS;
}

function scheduleNextStep(step, time) {
    activeTracks.forEach((track) => {
        if (track.pattern[step] !== 1) {
            return;
        }

        const baseNote = randomItem(track.noteSelection);
        const targetMidiNote = baseNote + track.octaveOffset * 12;
        const frequency = midiToFreq(targetMidiNote);
        const duration = (60 / currentBPM / 4) * (Math.random() * 1.5 + 0.5);

        triggerSynthEngine(track.engineType, frequency, duration, time, track);
    });
}

randomizeButton.addEventListener("click", generateNewPatch);

# The R4ND0M Synth

Algorithmic synthesizer inspired by the **Cyma Forma RND Synth**. With a single button press, this project generate and perform an entirely unique musical idea built from scratch via the **Web Audio API**.

---

## How it works: The music creation process

When you click the **Randomize** button, the system initiates a synchronized chain reaction to create a brand new composition:

### 1. Global DNA selection (tempo and scale)
* **The heartbeat (BPM):** A master tempo is randomly locked in between **85 and 140 BPM** to define the track's speed and clock intervals.
* **The emotional mood:** The system chooses a musical scale from a diverse modal library (e.g., *Acid Phrygian Dominant*, *Hirajoshi*, *Pentatonic Minor*, or *Whole Tone*) alongside a fundamental root key. This guarantees that all generated notes maintain perfect, natural harmony.

### 2. Assembly the dynamic track routing
* **The band:** The system produce **2 to 4 independent tracks**.
* **Instrument assignment:** Each track is assigned one of the sound engines:
  * **Subtractive:** Analog-style sawtooth sweeps through a moving lowpass filter.
  * **FM synthesis:** Dynamic frequency modulation matrix with randomized indices for metallic/glassy tones.
  * **Acid 303:** High-resonance, squelchy filter sweeps.
  * **Noise percussion:** Custom mathematical white-noise bursts passing through selective bandpass networks.
  * **Karplus-strong:** Physical string modeling using micro-burst loops.
  * **Supersaw and additive:** Thick, detuned stacks and multi-harmonic overtone arrays.
* **Frequency separation:** To keep the mix clean, Track 1 is structurally pushed down to handle basslines, while remaining channels manage leads, polyphonic pulses, or percussion.

### 3. Rhythmic (the euclidean algorithm)
Instead of standard repetitive drum patterns, the synth uses **Euclidean geometry** to generate rhythm:
* The code takes a random number of active pulses (hits) and mathematically distributes them as evenly as possible across a **16-step grid**. 
* Because each track receives a different mathematical division (e.g., 5 hits over 16 steps vs. 7 hits over 16 steps), shifting **polyrhythms** naturally emerge.

### 4. Melodic constraints
* Every track selects an exclusive subset of **4 specific notes** from the chosen global scale. 
* Constraining individual instruments to distinct, small note pools mimics deliberate human composition—giving each track a recognizable "hook" or voice instead of throwing chaotic, random notes across the canvas.

### 5. Live scheduling
Once the musical blueprint is finalized, an audio clock takes over, slicing time into 16th notes:
* As the clock advances, it checks the Euclidean pattern of all tracks simultaneously.
* If a hit is active, the browser instantly spins up raw sound nodes, applies dynamic gate lengths (note durations), sweeps envelopes, and routes the audio into a built-in spatial delay network before pushing it out to your speakers.


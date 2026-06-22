import { useState, useRef } from "react";

type Habitat = "forest" | "savanna" | "ocean";
type Difficulty = "easy" | "hard";
type Phase = "setup" | "watching" | "inputting" | "end";

interface Animal {
  id: string;
  emoji: string;
  label: string;
}

const HABITATS: Record<Habitat, { label: string; emoji: string; desc: string; animals: Animal[] }> = {
  forest: {
    label: "Forest",
    emoji: "🌲",
    desc: "Fox · Owl · Deer & more",
    animals: [
      { id: "fox", emoji: "🦊", label: "Fox" },
      { id: "owl", emoji: "🦉", label: "Owl" },
      { id: "deer", emoji: "🦌", label: "Deer" },
      { id: "bear", emoji: "🐻", label: "Bear" },
      { id: "hedgehog", emoji: "🦔", label: "Hedgehog" },
      { id: "wolf", emoji: "🐺", label: "Wolf" },
    ],
  },
  savanna: {
    label: "Savanna",
    emoji: "🌅",
    desc: "Lion · Elephant · Giraffe & more",
    animals: [
      { id: "lion", emoji: "🦁", label: "Lion" },
      { id: "elephant", emoji: "🐘", label: "Elephant" },
      { id: "giraffe", emoji: "🦒", label: "Giraffe" },
      { id: "zebra", emoji: "🦓", label: "Zebra" },
      { id: "rhino", emoji: "🦏", label: "Rhino" },
      { id: "cheetah", emoji: "🐆", label: "Cheetah" },
    ],
  },
  ocean: {
    label: "Ocean",
    emoji: "🌊",
    desc: "Dolphin · Octopus · Shark & more",
    animals: [
      { id: "dolphin", emoji: "🐬", label: "Dolphin" },
      { id: "octopus", emoji: "🐙", label: "Octopus" },
      { id: "shark", emoji: "🦈", label: "Shark" },
      { id: "clownfish", emoji: "🐠", label: "Clownfish" },
      { id: "whale", emoji: "🐋", label: "Whale" },
      { id: "turtle", emoji: "🐢", label: "Turtle" },
    ],
  },
};

// Pentatonic scale — each animal index gets a distinct tone
const TONES = [261.63, 293.66, 329.63, 392.0, 440.0, 493.88];

function playTone(animalIdx: number, durationMs = 260) {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = "sine";
    osc.frequency.value = TONES[animalIdx % TONES.length];
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationMs / 1000);
    osc.start();
    osc.stop(ctx.currentTime + durationMs / 1000);
  } catch (_) {}
}

// SVG progress ring — Gestalt closure principle
function ProgressRing({ progress, label }: { progress: number; label: string }) {
  const r = 22;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(Math.max(progress, 0), 1));
  return (
    <div className="relative w-14 h-14 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" width="56" height="56" aria-hidden="true">
        <circle cx="28" cy="28" r={r} fill="none" stroke="#E2DDD4" strokeWidth="3" />
        <circle
          cx="28" cy="28" r={r} fill="none"
          stroke="#9CAF88" strokeWidth="3"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 0.4s ease" }}
        />
      </svg>
      <span className="relative text-sm font-bold text-[#4a6741] font-sans">{label}</span>
    </div>
  );
}

// Reusable check badge
function CheckBadge() {
  return (
    <div className="w-5 h-5 rounded-full bg-[#9CAF88] flex items-center justify-center flex-shrink-0">
      <svg width="10" height="8" viewBox="0 0 10 8" fill="none" aria-hidden="true">
        <path d="M1 4L3.5 6.5L9 1" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </div>
  );
}

// Picker card — Gestalt similarity (habitat and difficulty share identical shape)
function PickerCard({
  emoji, label, sub, selected, onClick,
}: { emoji: string; label: string; sub: string; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-4 rounded-2xl px-5 py-4 border-2 text-left w-full transition-all duration-200 ${
        selected
          ? "border-[#9CAF88] bg-[#EFF4EB] shadow-sm"
          : "border-[#E2DDD4] bg-white hover:border-[#C8D5B9] hover:bg-[#FAFAF7]"
      }`}
    >
      <span className="text-3xl leading-none">{emoji}</span>
      <div className="flex-1 min-w-0">
        <div className="font-semibold text-[#2D3B2D] text-lg leading-tight font-sans">{label}</div>
        <div className="text-[#7A8C70] text-sm font-sans">{sub}</div>
      </div>
      {selected && <CheckBadge />}
    </button>
  );
}

// Toggle row
function Toggle({
  icon, label, sub, val, onToggle,
}: { icon: string; label: string; sub: string; val: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-center justify-between px-5 py-4">
      <div className="flex items-center gap-3">
        <span className="text-xl leading-none">{icon}</span>
        <div>
          <div className="font-medium text-[#2D3B2D] font-sans">{label}</div>
          <div className="text-sm text-[#7A8C70] font-sans">{sub}</div>
        </div>
      </div>
      <button
        onClick={onToggle}
        role="switch"
        aria-checked={val}
        aria-label={label}
        className={`relative w-12 h-7 rounded-full transition-colors duration-300 focus:outline-none focus:ring-2 focus:ring-[#9CAF88] focus:ring-offset-2 ${
          val ? "bg-[#9CAF88]" : "bg-[#D0CCC5]"
        }`}
      >
        <div
          className={`absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-sm transition-transform duration-300 ${
            val ? "translate-x-5" : "translate-x-0.5"
          }`}
        />
      </button>
    </div>
  );
}

// Section wrapper — Gestalt proximity (groups controls with whitespace between)
function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h2
        className="text-xl font-semibold text-[#2D3B2D] mb-3"
        style={{ fontFamily: "'Lora', serif" }}
      >
        {title}
      </h2>
      <div className="flex flex-col gap-3">{children}</div>
    </div>
  );
}

export default function App() {
  // Settings
  const [habitat, setHabitat] = useState<Habitat>("forest");
  const [difficulty, setDifficulty] = useState<Difficulty>("easy");
  const [soundOn, setSoundOn] = useState(true);
  const [largeAnimals, setLargeAnimals] = useState(false);

  // Game state
  const [phase, setPhase] = useState<Phase>("setup");
  const [sequence, setSequence] = useState<number[]>([]);
  const [playerInput, setPlayerInput] = useState<number[]>([]);
  const [glowIndex, setGlowIndex] = useState<number | null>(null);   // sequence playback glow
  const [tapIndex, setTapIndex] = useState<number | null>(null);      // player tap flash
  const [wrongIndex, setWrongIndex] = useState<number | null>(null);  // wrong tap highlight
  const [correctFlash, setCorrectFlash] = useState(false);
  const [round, setRound] = useState(1);
  const [streak, setStreak] = useState(0);
  const [bestStreak, setBestStreak] = useState(0);
  const [timePlayed, setTimePlayed] = useState(0);

  const timeoutsRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const startTimeRef = useRef<number>(0);
  const soundRef = useRef(soundOn);
  soundRef.current = soundOn;

  const animalCount = difficulty === "easy" ? 4 : 6;
  const animals = HABITATS[habitat].animals.slice(0, animalCount);
  const flashMs = difficulty === "easy" ? 750 : 480;
  const pauseMs = difficulty === "easy" ? 380 : 220;

  function sched(fn: () => void, ms: number) {
    const id = setTimeout(fn, ms);
    timeoutsRef.current.push(id);
  }

  function cancelAll() {
    timeoutsRef.current.forEach(clearTimeout);
    timeoutsRef.current = [];
  }

  function doPlaySequence(seq: number[]) {
    setPhase("watching");
    setGlowIndex(null);
    setPlayerInput([]);
    setWrongIndex(null);
    setTapIndex(null);
    setCorrectFlash(false);
    let t = 550;
    seq.forEach((idx) => {
      sched(() => {
        setGlowIndex(idx);
        if (soundRef.current) playTone(idx, flashMs - 100);
      }, t);
      t += flashMs;
      sched(() => setGlowIndex(null), t);
      t += pauseMs;
    });
    sched(() => {
      setPhase("inputting");
      setPlayerInput([]);
    }, t + 300);
  }

  function startGame() {
    cancelAll();
    const first = Math.floor(Math.random() * animalCount);
    const seq = [first];
    setSequence(seq);
    setRound(1);
    setStreak(0);
    setPlayerInput([]);
    setGlowIndex(null);
    setWrongIndex(null);
    setTapIndex(null);
    setCorrectFlash(false);
    startTimeRef.current = Date.now();
    doPlaySequence(seq);
  }

  function handleTap(idx: number) {
    if (phase !== "inputting" || wrongIndex !== null) return;
    const newInput = [...playerInput, idx];
    const pos = newInput.length - 1;

    setTapIndex(idx);
    if (soundRef.current) playTone(idx, 180);
    sched(() => setTapIndex(null), 230);

    if (newInput[pos] !== sequence[pos]) {
      setWrongIndex(idx);
      sched(() => {
        setWrongIndex(null);
        setTimePlayed(Math.round((Date.now() - startTimeRef.current) / 1000));
        setPhase("end");
      }, 950);
      return;
    }

    setPlayerInput(newInput);

    if (newInput.length === sequence.length) {
      const newStreak = streak + 1;
      setStreak(newStreak);
      setBestStreak((prev) => Math.max(prev, newStreak));
      setCorrectFlash(true);
      sched(() => setCorrectFlash(false), 700);
      sched(() => {
        const next = Math.floor(Math.random() * animalCount);
        const newSeq = [...sequence, next];
        setSequence(newSeq);
        setRound((r) => r + 1);
        doPlaySequence(newSeq);
      }, 950);
    }
  }

  function replaySeq() {
    if (phase !== "inputting") return;
    cancelAll();
    doPlaySequence(sequence);
  }

  // ── SETUP SCREEN ────────────────────────────────────────────────────────────
  if (phase === "setup") {
    return (
      <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center px-5 py-10">
        <div className="w-full max-w-sm">
          {/* Title */}
          <div className="text-center mb-10">
            <h1
              className="text-5xl font-semibold text-[#2D3B2D] mb-3 tracking-tight"
              style={{ fontFamily: "'Lora', serif" }}
            >
              EchoTrail
            </h1>
            <p className="text-[#6B7C61] text-lg leading-relaxed font-sans">
              Watch the animals light up, then tap them back in the same gentle order.
            </p>
          </div>

          {/* Habitat — Gestalt similarity: all three cards share identical shape */}
          <Section title="Habitat">
            {(["forest", "savanna", "ocean"] as Habitat[]).map((h) => (
              <PickerCard
                key={h}
                emoji={HABITATS[h].emoji}
                label={HABITATS[h].label}
                sub={HABITATS[h].desc}
                selected={habitat === h}
                onClick={() => setHabitat(h)}
              />
            ))}
          </Section>

          {/* Difficulty — same PickerCard shape as habitat (similarity principle) */}
          <Section title="Difficulty">
            <PickerCard
              emoji="🌿"
              label="Easy"
              sub="4 animals · unhurried pace"
              selected={difficulty === "easy"}
              onClick={() => setDifficulty("easy")}
            />
            <PickerCard
              emoji="⚡"
              label="Hard"
              sub="6 animals · quicker rhythm"
              selected={difficulty === "hard"}
              onClick={() => setDifficulty("hard")}
            />
          </Section>

          {/* Options — Gestalt proximity: toggles grouped as one panel */}
          <Section title="Options">
            <div className="bg-white rounded-2xl border border-[#E2DDD4] overflow-hidden divide-y divide-[#F5F2EC]">
              <Toggle
                icon="🔔"
                label="Sound on"
                sub="Gentle tones for each animal"
                val={soundOn}
                onToggle={() => setSoundOn((v) => !v)}
              />
              <Toggle
                icon="🔍"
                label="Large animals"
                sub="Bigger cards for easier tapping"
                val={largeAnimals}
                onToggle={() => setLargeAnimals((v) => !v)}
              />
            </div>
          </Section>

          <button
            onClick={startGame}
            className="w-full mt-1 py-5 rounded-full bg-[#9CAF88] text-white font-semibold text-xl shadow-md hover:bg-[#87987A] active:scale-95 transition-all duration-200 font-sans"
          >
            Begin Trail
          </button>
        </div>
      </div>
    );
  }

  // ── END SCREEN ──────────────────────────────────────────────────────────────
  if (phase === "end") {
    const stars = streak >= 8 ? 3 : streak >= 4 ? 2 : streak >= 1 ? 1 : 0;
    const encouragement =
      streak >= 8
        ? "Remarkable memory! You walked the whole trail."
        : streak >= 5
        ? "Great run! Your memory is growing stronger."
        : streak >= 3
        ? "Well done! Each trail builds your confidence."
        : streak >= 1
        ? "Good start! Come back for another calm round."
        : "Keep going — every journey begins with one step.";

    return (
      <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm bg-white rounded-3xl border border-[#E2DDD4] shadow-sm px-7 py-8">
          {/* Stars */}
          <div className="flex justify-center gap-3 mb-5">
            {[1, 2, 3].map((n) => (
              <span
                key={n}
                className="text-4xl transition-all duration-300"
                style={{ opacity: n <= stars ? 1 : 0.18, transform: n <= stars ? "scale(1.1)" : "scale(1)" }}
              >
                ⭐
              </span>
            ))}
          </div>

          <h2
            className="text-3xl font-semibold text-[#2D3B2D] text-center mb-2"
            style={{ fontFamily: "'Lora', serif" }}
          >
            {streak > 0 ? "Great run!" : "Nice try!"}
          </h2>
          <p className="text-[#6B7C61] text-center mb-6 leading-relaxed font-sans">{encouragement}</p>

          {/* Stats grid — 2×2 */}
          <div className="grid grid-cols-2 gap-3 mb-6">
            {[
              { label: "Rounds won", value: streak },
              { label: "Best ever", value: bestStreak },
              { label: "Time played", value: `${timePlayed}s` },
              { label: "Habitat", value: HABITATS[habitat].label },
            ].map((stat) => (
              <div key={stat.label} className="bg-[#F5F2EC] rounded-2xl px-4 py-3 text-center">
                <div className="font-bold text-2xl text-[#2D3B2D] font-sans">{stat.value}</div>
                <div className="text-xs text-[#7A8C70] mt-0.5 font-sans">{stat.label}</div>
              </div>
            ))}
          </div>

          {/* Calm tip box */}
          <div className="bg-[#EFF4EB] rounded-2xl px-4 py-3 mb-6 text-sm text-[#5A7050] leading-relaxed font-sans">
            💡 <strong>Tip:</strong> Try switching to a new habitat — fresh animals keep your memory engaged differently.
          </div>

          {/* Action buttons */}
          <div className="flex flex-col gap-3">
            <button
              onClick={startGame}
              className="w-full py-4 rounded-full bg-[#9CAF88] text-white font-semibold text-lg hover:bg-[#87987A] active:scale-95 transition-all duration-200 font-sans"
            >
              Play again
            </button>
            <button
              onClick={() => setPhase("setup")}
              className="w-full py-4 rounded-full border-2 border-[#9CAF88] text-[#9CAF88] font-semibold text-lg hover:bg-[#EFF4EB] active:scale-95 transition-all duration-200 font-sans"
            >
              Change habitat
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── GAMEPLAY SCREEN ─────────────────────────────────────────────────────────
  const progress = sequence.length > 0 ? playerInput.length / sequence.length : 0;

  const statusMsg =
    phase === "watching"
      ? "Watch carefully…"
      : correctFlash
      ? "✓ Well done! Next round…"
      : "Now tap the same order";

  const statusColor =
    phase === "watching"
      ? "text-[#6B7C61]"
      : correctFlash
      ? "text-[#4a7241]"
      : "text-[#4a6741]";

  const gridCols = animalCount === 4 ? "grid-cols-2" : "grid-cols-3";

  return (
    <div className="min-h-screen bg-[#FAF7F0] flex flex-col items-center px-4 pt-5 pb-10">
      {/* Top bar */}
      <div className="w-full max-w-sm flex items-center justify-between mb-4">
        <button
          onClick={() => { cancelAll(); setPhase("setup"); }}
          className="text-[#9CAF88] text-sm font-medium font-sans hover:text-[#6B8A5E] transition-colors"
        >
          ← Back
        </button>
        <span className="text-[#6B7C61] text-sm font-sans">
          {HABITATS[habitat].emoji} {HABITATS[habitat].label} · {difficulty === "easy" ? "Easy" : "Hard"}
        </span>
        <span className="text-[#9CAF88] text-sm font-semibold font-sans">🔥 {streak}</span>
      </div>

      {/* Thin progress bar — Gestalt figure/ground: fills in as player taps */}
      <div className="w-full max-w-sm h-1.5 bg-[#E2DDD4] rounded-full mb-6 overflow-hidden">
        <div
          className="h-full bg-[#9CAF88] rounded-full transition-all duration-300"
          style={{ width: `${phase === "watching" ? 0 : progress * 100}%` }}
        />
      </div>

      {/* Round indicator with circular progress ring — Gestalt closure */}
      <div className="flex items-center gap-4 mb-5">
        <ProgressRing progress={progress} label={String(round)} />
        <div>
          <div className="text-xs text-[#7A8C70] uppercase tracking-wide font-medium font-sans">Round</div>
          <div className="text-sm text-[#4a6741] font-sans">
            {phase === "inputting"
              ? `${playerInput.length} / ${sequence.length} tapped`
              : `Sequence of ${sequence.length}`}
          </div>
        </div>
      </div>

      {/* Status message */}
      <p
        className={`text-lg font-medium mb-6 text-center min-h-7 transition-all duration-200 font-sans ${statusColor}`}
      >
        {statusMsg}
      </p>

      {/* Animal grid — figure/ground: glowing card pops forward against receded grid */}
      <div className={`w-full max-w-sm grid ${gridCols} gap-3 mb-7`}>
        {animals.map((animal, idx) => {
          const isGlow = glowIndex === idx;
          const isTap = tapIndex === idx;
          const isWrong = wrongIndex === idx;
          const wasTapped = playerInput.includes(idx) && phase === "inputting";

          let borderBg = "border-[#E2DDD4] bg-white";
          let glowShadow = "";
          let scaleClass = "";

          if (isGlow) {
            borderBg = "border-[#9CAF88] bg-[#EFF4EB]";
            glowShadow = "shadow-[0_0_30px_rgba(156,175,136,0.55)]";
            scaleClass = "scale-105";
          } else if (isWrong) {
            borderBg = "border-[#C07850] bg-[#FDF0EA]";
            scaleClass = "scale-95";
          } else if (isTap) {
            borderBg = "border-[#9CAF88] bg-[#EFF4EB]";
            scaleClass = "scale-105";
          } else if (wasTapped) {
            borderBg = "border-[#C8D5B9] bg-[#F5F7F3]";
          }

          const labelColor =
            isGlow || isTap
              ? "text-[#4a6741]"
              : isWrong
              ? "text-[#B07050]"
              : "text-[#7A8C70]";

          return (
            <button
              key={animal.id}
              onClick={() => handleTap(idx)}
              disabled={phase !== "inputting" || wrongIndex !== null}
              className={[
                "flex flex-col items-center justify-center rounded-3xl border-2 transition-all duration-200 select-none",
                largeAnimals ? "py-7 px-4" : "py-5 px-3",
                borderBg,
                glowShadow,
                scaleClass,
                phase === "inputting" && wrongIndex === null
                  ? "cursor-pointer hover:border-[#C8D5B9] hover:bg-[#F8F9F6]"
                  : "cursor-default",
              ].join(" ")}
            >
              <span className={largeAnimals ? "text-5xl leading-none" : "text-3xl leading-none"}>
                {animal.emoji}
              </span>
              <span className={`font-medium mt-1.5 font-sans ${largeAnimals ? "text-sm" : "text-xs"} ${labelColor}`}>
                {animal.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Replay button — only shown during inputting phase */}
      {phase === "inputting" && (
        <button
          onClick={replaySeq}
          className="flex items-center gap-2 px-7 py-3 rounded-full border border-[#C8D5B9] bg-white text-[#6B7C61] text-sm font-medium font-sans hover:bg-[#F5F7F3] hover:border-[#9CAF88] transition-all duration-200"
        >
          <span className="text-base">↺</span> Replay sequence
        </button>
      )}
    </div>
  );
}

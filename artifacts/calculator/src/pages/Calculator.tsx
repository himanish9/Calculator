import { useState, useEffect, useCallback, useRef } from "react";

type HistoryEntry = { expression: string; result: string };

const BUTTON_SOUND_FREQ = 800;

function playClick() {
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.connect(g);
    g.connect(ctx.destination);
    o.frequency.value = BUTTON_SOUND_FREQ;
    o.type = "sine";
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.07);
    o.start(ctx.currentTime);
    o.stop(ctx.currentTime + 0.07);
  } catch {}
}

function formatNum(val: string): string {
  if (!val || val === "Error") return val;
  const endsWithDot = val.endsWith(".");
  const parts = val.split(".");
  const intStr = parts[0].replace(/-/, "");
  const negative = parts[0].startsWith("-");
  const formatted = parseInt(intStr || "0", 10).toLocaleString("en-US");
  const result = (negative ? "-" : "") + formatted + (parts.length > 1 ? "." + parts[1] : "");
  return endsWithDot ? result + "." : result;
}

function displayFontSize(s: string): string {
  const l = s.replace(/,/g, "").length;
  if (l > 14) return "text-xl";
  if (l > 10) return "text-2xl";
  if (l > 7) return "text-3xl";
  return "text-4xl";
}

export default function Calculator() {
  const [display, setDisplay] = useState("0");
  const [expression, setExpression] = useState("");
  const [operator, setOperator] = useState<string | null>(null);
  const [prevValue, setPrevValue] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [memory, setMemory] = useState(0);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [darkMode, setDarkMode] = useState(true);
  const [resultFlash, setResultFlash] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const displayRef = useRef<HTMLDivElement>(null);

  const triggerFlash = () => {
    setResultFlash(true);
    setTimeout(() => setResultFlash(false), 400);
  };

  const sound = useCallback(() => { if (soundEnabled) playClick(); }, [soundEnabled]);

  const addHistory = (expr: string, res: string) => {
    setHistory(prev => [{ expression: expr, result: res }, ...prev].slice(0, 5));
  };

  const clear = useCallback(() => {
    setDisplay("0");
    setExpression("");
    setOperator(null);
    setPrevValue(null);
    setWaitingForOperand(false);
  }, []);

  const deleteLast = useCallback(() => {
    if (waitingForOperand) return;
    if (display.length === 1 || (display.length === 2 && display.startsWith("-"))) {
      setDisplay("0");
    } else {
      setDisplay(display.slice(0, -1));
    }
  }, [display, waitingForOperand]);

  const appendDigit = useCallback((digit: string) => {
    if (display === "Error") { setDisplay(digit); setWaitingForOperand(false); return; }
    if (waitingForOperand) {
      setDisplay(digit);
      setWaitingForOperand(false);
    } else {
      if (display === "0" && digit !== ".") setDisplay(digit);
      else if (digit === "." && display.includes(".")) return;
      else if (display.replace("-", "").length >= 15) return;
      else setDisplay(display + digit);
    }
  }, [display, waitingForOperand]);

  const applyOperator = useCallback((op: string) => {
    if (display === "Error") return;
    const current = parseFloat(display);
    if (prevValue !== null && !waitingForOperand) {
      const prev = parseFloat(prevValue);
      let result: number;
      switch (operator) {
        case "+": result = prev + current; break;
        case "-": result = prev - current; break;
        case "×": result = prev * current; break;
        case "÷": result = current === 0 ? NaN : prev / current; break;
        default: result = current;
      }
      const resultStr = isNaN(result) || !isFinite(result) ? "Error" : String(parseFloat(result.toPrecision(12)));
      setDisplay(resultStr);
      setPrevValue(resultStr);
      const opSym = op;
      setExpression(resultStr + " " + opSym);
    } else {
      setPrevValue(display);
      setExpression(display + " " + op);
    }
    setOperator(op);
    setWaitingForOperand(true);
  }, [display, operator, prevValue, waitingForOperand]);

  const calculate = useCallback(() => {
    if (!operator || prevValue === null) return;
    const prev = parseFloat(prevValue);
    const current = parseFloat(display);
    let result: number;
    switch (operator) {
      case "+": result = prev + current; break;
      case "-": result = prev - current; break;
      case "×": result = prev * current; break;
      case "÷": result = current === 0 ? NaN : prev / current; break;
      default: result = current;
    }
    const resultStr = isNaN(result) || !isFinite(result) ? "Error" : String(parseFloat(result.toPrecision(12)));
    const expr = `${prevValue} ${operator} ${display}`;
    addHistory(expr, resultStr);
    setExpression(expr + " =");
    setDisplay(resultStr);
    setOperator(null);
    setPrevValue(null);
    setWaitingForOperand(true);
    triggerFlash();
  }, [display, operator, prevValue]);

  const negate = useCallback(() => {
    if (display === "0" || display === "Error") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : "-" + display);
  }, [display]);

  const percent = useCallback(() => {
    const val = parseFloat(display);
    if (isNaN(val)) return;
    setDisplay(String(parseFloat((val / 100).toPrecision(12))));
  }, [display]);

  const memAdd = () => setMemory(m => m + parseFloat(display || "0"));
  const memSub = () => setMemory(m => m - parseFloat(display || "0"));
  const memRecall = () => { setDisplay(String(memory)); setWaitingForOperand(false); };
  const memClear = () => setMemory(0);

  useEffect(() => {
    const keyMap: Record<string, () => void> = {
      "0": () => appendDigit("0"), "1": () => appendDigit("1"),
      "2": () => appendDigit("2"), "3": () => appendDigit("3"),
      "4": () => appendDigit("4"), "5": () => appendDigit("5"),
      "6": () => appendDigit("6"), "7": () => appendDigit("7"),
      "8": () => appendDigit("8"), "9": () => appendDigit("9"),
      ".": () => appendDigit("."), ",": () => appendDigit("."),
      "+": () => applyOperator("+"), "-": () => applyOperator("-"),
      "*": () => applyOperator("×"), "/": () => applyOperator("÷"),
      "Enter": calculate, "=": calculate,
      "Backspace": deleteLast, "Delete": clear, "Escape": clear,
      "%": percent,
    };

    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const fn = keyMap[e.key];
      if (fn) {
        e.preventDefault();
        fn();
        setPressedKey(e.key);
        sound();
        setTimeout(() => setPressedKey(null), 120);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [appendDigit, applyOperator, calculate, deleteLast, clear, percent, sound]);

  const btn = (label: string, onClick: () => void, style: string, extraClass = "") => {
    const isPressed = pressedKey === label || (label === "=" && (pressedKey === "Enter" || pressedKey === "="))
      || (label === "⌫" && pressedKey === "Backspace") || (label === "C" && (pressedKey === "Delete" || pressedKey === "Escape"))
      || (label === "+" && pressedKey === "+") || (label === "-" && pressedKey === "-")
      || (label === "×" && pressedKey === "*") || (label === "÷" && pressedKey === "/")
      || (label === "%" && pressedKey === "%");

    return (
      <button
        key={label + style}
        onClick={() => { sound(); onClick(); }}
        className={`
          ${style} ${extraClass}
          rounded-2xl font-semibold text-lg
          flex items-center justify-center
          transition-all duration-100 cursor-pointer select-none
          ${isPressed ? "scale-90 brightness-75" : "active:scale-90 active:brightness-75"}
          hover:brightness-110 hover:shadow-lg
          focus:outline-none
        `}
        style={{ minHeight: 64 }}
      >
        {label}
      </button>
    );
  };

  const bg = darkMode
    ? "bg-gradient-to-br from-indigo-950 via-purple-950 to-pink-950"
    : "bg-gradient-to-br from-violet-200 via-fuchsia-100 to-pink-200";

  const card = darkMode
    ? "bg-white/5 backdrop-blur-2xl border border-white/10 shadow-2xl"
    : "bg-white/40 backdrop-blur-2xl border border-white/60 shadow-2xl";

  const displayBg = darkMode ? "bg-black/30" : "bg-white/50";
  const exprColor = darkMode ? "text-white/40" : "text-black/40";
  const displayColor = darkMode ? "text-white" : "text-gray-900";
  const histBg = darkMode ? "bg-white/5 border-white/10" : "bg-black/5 border-black/10";
  const histText = darkMode ? "text-white/60" : "text-black/60";
  const memBg = darkMode
    ? "bg-white/10 text-white/70 hover:bg-white/20"
    : "bg-black/10 text-black/60 hover:bg-black/20";
  const numBg = darkMode
    ? "bg-white/10 text-white shadow-md hover:bg-white/20"
    : "bg-white/70 text-gray-800 shadow-md hover:bg-white/90";
  const opBg = "bg-orange-500 text-white shadow-orange-500/40 shadow-md hover:bg-orange-400";
  const eqBg = "bg-gradient-to-br from-emerald-400 to-teal-500 text-white shadow-emerald-500/40 shadow-md hover:from-emerald-300 hover:to-teal-400";
  const clrBg = "bg-gradient-to-br from-red-500 to-rose-600 text-white shadow-red-500/40 shadow-md hover:from-red-400 hover:to-rose-500";
  const delBg = darkMode
    ? "bg-rose-500/20 text-rose-300 hover:bg-rose-500/30"
    : "bg-rose-500/20 text-rose-600 hover:bg-rose-500/30";
  const utilBg = darkMode
    ? "bg-purple-500/30 text-purple-200 hover:bg-purple-500/50"
    : "bg-purple-500/20 text-purple-700 hover:bg-purple-500/30";

  return (
    <div className={`min-h-screen ${bg} flex items-center justify-center p-4 transition-all duration-500`}>
      {/* Glowing orbs */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute -top-32 -left-32 w-96 h-96 rounded-full blur-3xl opacity-30 ${darkMode ? "bg-purple-600" : "bg-purple-400"}`} />
        <div className={`absolute -bottom-32 -right-32 w-96 h-96 rounded-full blur-3xl opacity-30 ${darkMode ? "bg-pink-600" : "bg-pink-400"}`} />
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-64 h-64 rounded-full blur-3xl opacity-20 ${darkMode ? "bg-blue-600" : "bg-blue-400"}`} />
      </div>

      <div className="w-full max-w-sm relative z-10">
        {/* Toggle row */}
        <div className="flex justify-between items-center mb-3 px-1">
          <button
            onClick={() => setDarkMode(d => !d)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${darkMode ? "bg-white/10 text-white/70 hover:bg-white/20" : "bg-black/10 text-black/60 hover:bg-black/20"}`}
          >
            {darkMode ? "☀ Light" : "🌙 Dark"}
          </button>
          <button
            onClick={() => setSoundEnabled(s => !s)}
            className={`text-xs px-3 py-1.5 rounded-full font-medium transition-all ${darkMode ? "bg-white/10 text-white/70 hover:bg-white/20" : "bg-black/10 text-black/60 hover:bg-black/20"}`}
          >
            {soundEnabled ? "🔊 Sound" : "🔇 Muted"}
          </button>
        </div>

        {/* Calculator card */}
        <div className={`${card} rounded-3xl overflow-hidden p-4 space-y-3`}>

          {/* Memory buttons */}
          <div className="grid grid-cols-4 gap-2">
            {[
              { label: "MC", fn: memClear },
              { label: "MR", fn: memRecall },
              { label: "M-", fn: memSub },
              { label: "M+", fn: memAdd },
            ].map(({ label, fn }) => (
              <button
                key={label}
                onClick={() => { sound(); fn(); }}
                className={`${memBg} rounded-xl text-xs font-semibold py-2 transition-all active:scale-95 focus:outline-none`}
              >
                {label}
                {label === "MR" && memory !== 0 && (
                  <span className="ml-1 text-[9px] opacity-60">({memory})</span>
                )}
              </button>
            ))}
          </div>

          {/* Display */}
          <div className={`${displayBg} rounded-2xl px-4 py-3`} ref={displayRef}>
            <div className={`text-right ${exprColor} text-sm h-5 truncate`}>{expression || " "}</div>
            <div
              className={`text-right ${displayColor} font-light tracking-tight mt-1 transition-all duration-300
                ${displayFontSize(formatNum(display))}
                ${resultFlash ? "scale-105 text-emerald-400" : "scale-100"}
              `}
              style={{ transition: "transform 0.3s, color 0.3s" }}
            >
              {display === "Error" ? (
                <span className="text-red-400 text-2xl">Error</span>
              ) : formatNum(display)}
            </div>
          </div>

          {/* Buttons */}
          <div className="grid grid-cols-4 gap-2">
            {btn("C", clear, clrBg)}
            {btn("+/-", negate, utilBg)}
            {btn("%", percent, utilBg)}
            {btn("÷", () => applyOperator("÷"), opBg, operator === "÷" && waitingForOperand ? "ring-2 ring-white/50" : "")}

            {btn("7", () => appendDigit("7"), numBg)}
            {btn("8", () => appendDigit("8"), numBg)}
            {btn("9", () => appendDigit("9"), numBg)}
            {btn("×", () => applyOperator("×"), opBg, operator === "×" && waitingForOperand ? "ring-2 ring-white/50" : "")}

            {btn("4", () => appendDigit("4"), numBg)}
            {btn("5", () => appendDigit("5"), numBg)}
            {btn("6", () => appendDigit("6"), numBg)}
            {btn("-", () => applyOperator("-"), opBg, operator === "-" && waitingForOperand ? "ring-2 ring-white/50" : "")}

            {btn("1", () => appendDigit("1"), numBg)}
            {btn("2", () => appendDigit("2"), numBg)}
            {btn("3", () => appendDigit("3"), numBg)}
            {btn("+", () => applyOperator("+"), opBg, operator === "+" && waitingForOperand ? "ring-2 ring-white/50" : "")}

            {/* Wide 0 button */}
            <button
              onClick={() => { sound(); appendDigit("0"); }}
              className={`${numBg} rounded-2xl font-semibold text-lg flex items-center pl-6 col-span-2 transition-all duration-100 cursor-pointer select-none active:scale-95 active:brightness-75 hover:brightness-110 hover:shadow-lg focus:outline-none`}
              style={{ minHeight: 64 }}
            >
              0
            </button>
            {btn(".", () => appendDigit("."), numBg)}
            {btn("=", calculate, eqBg)}
          </div>

          {/* Delete button */}
          <button
            onClick={() => { sound(); deleteLast(); }}
            className={`${delBg} w-full rounded-2xl py-3 font-semibold text-sm tracking-widest transition-all active:scale-95 focus:outline-none`}
          >
            ⌫ DELETE
          </button>
        </div>

        {/* History */}
        {history.length > 0 && (
          <div className={`mt-3 ${histBg} border rounded-2xl p-3 space-y-1.5 backdrop-blur-md`}>
            <div className={`text-xs font-semibold uppercase tracking-wider ${histText} mb-2`}>History</div>
            {history.map((h, i) => (
              <button
                key={i}
                onClick={() => { sound(); setDisplay(h.result); setWaitingForOperand(true); }}
                className={`w-full text-right block ${histText} hover:brightness-125 transition-all`}
              >
                <span className="text-xs opacity-70">{h.expression} = </span>
                <span className="text-sm font-medium">{h.result}</span>
              </button>
            ))}
          </div>
        )}
        <p className={`text-center text-xs mt-4 font-semibold tracking-widest uppercase ${darkMode ? "text-white/30" : "text-black/30"}`}>
          Made by Sunkara Himanish
        </p>
      </div>
    </div>
  );
}

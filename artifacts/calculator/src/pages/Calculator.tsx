import { useState, useCallback } from "react";

type ButtonType = "number" | "operator" | "clear" | "equals" | "decimal" | "negate" | "percent";

interface CalcButton {
  label: string;
  value: string;
  type: ButtonType;
  wide?: boolean;
}

const buttons: CalcButton[] = [
  { label: "C", value: "clear", type: "clear" },
  { label: "+/-", value: "negate", type: "negate" },
  { label: "%", value: "percent", type: "percent" },
  { label: "÷", value: "/", type: "operator" },
  { label: "7", value: "7", type: "number" },
  { label: "8", value: "8", type: "number" },
  { label: "9", value: "9", type: "number" },
  { label: "×", value: "*", type: "operator" },
  { label: "4", value: "4", type: "number" },
  { label: "5", value: "5", type: "number" },
  { label: "6", value: "6", type: "number" },
  { label: "-", value: "-", type: "operator" },
  { label: "1", value: "1", type: "number" },
  { label: "2", value: "2", type: "number" },
  { label: "3", value: "3", type: "number" },
  { label: "+", value: "+", type: "operator" },
  { label: "0", value: "0", type: "number", wide: true },
  { label: ".", value: "decimal", type: "decimal" },
  { label: "=", value: "equals", type: "equals" },
];

function formatDisplay(value: string): string {
  const num = parseFloat(value);
  if (isNaN(num)) return value;
  if (value.endsWith(".")) return value;
  if (value.includes(".")) {
    const parts = value.split(".");
    const intPart = parseInt(parts[0]).toLocaleString("en-US");
    return `${intPart}.${parts[1]}`;
  }
  return parseInt(value).toLocaleString("en-US");
}

function getFontSize(display: string): string {
  if (display.length > 12) return "text-2xl";
  if (display.length > 9) return "text-3xl";
  if (display.length > 6) return "text-4xl";
  return "text-5xl";
}

export default function Calculator() {
  const [display, setDisplay] = useState("0");
  const [operator, setOperator] = useState<string | null>(null);
  const [prevValue, setPrevValue] = useState<string | null>(null);
  const [waitingForOperand, setWaitingForOperand] = useState(false);
  const [expression, setExpression] = useState("");

  const handleClear = useCallback(() => {
    setDisplay("0");
    setOperator(null);
    setPrevValue(null);
    setWaitingForOperand(false);
    setExpression("");
  }, []);

  const handleNumber = useCallback((value: string) => {
    if (waitingForOperand) {
      setDisplay(value);
      setWaitingForOperand(false);
    } else {
      setDisplay(display === "0" ? value : display + value);
    }
  }, [display, waitingForOperand]);

  const handleDecimal = useCallback(() => {
    if (waitingForOperand) {
      setDisplay("0.");
      setWaitingForOperand(false);
      return;
    }
    if (!display.includes(".")) {
      setDisplay(display + ".");
    }
  }, [display, waitingForOperand]);

  const handleNegate = useCallback(() => {
    if (display !== "0") {
      setDisplay(display.startsWith("-") ? display.slice(1) : "-" + display);
    }
  }, [display]);

  const handlePercent = useCallback(() => {
    const value = parseFloat(display);
    setDisplay(String(value / 100));
  }, [display]);

  const handleOperator = useCallback((op: string) => {
    const current = parseFloat(display);

    if (prevValue !== null && !waitingForOperand) {
      const prev = parseFloat(prevValue);
      let result: number;
      switch (operator) {
        case "+": result = prev + current; break;
        case "-": result = prev - current; break;
        case "*": result = prev * current; break;
        case "/": result = current === 0 ? NaN : prev / current; break;
        default: result = current;
      }
      const resultStr = isNaN(result) ? "Error" : String(parseFloat(result.toPrecision(12)));
      setDisplay(resultStr);
      setPrevValue(resultStr);
      setExpression(resultStr + " " + op);
    } else {
      setPrevValue(display);
      setExpression(display + " " + op);
    }

    setOperator(op);
    setWaitingForOperand(true);
  }, [display, operator, prevValue, waitingForOperand]);

  const handleEquals = useCallback(() => {
    if (operator === null || prevValue === null) return;

    const prev = parseFloat(prevValue);
    const current = parseFloat(display);
    let result: number;

    switch (operator) {
      case "+": result = prev + current; break;
      case "-": result = prev - current; break;
      case "*": result = prev * current; break;
      case "/": result = current === 0 ? NaN : prev / current; break;
      default: result = current;
    }

    const resultStr = isNaN(result) ? "Error" : String(parseFloat(result.toPrecision(12)));
    setExpression(`${prevValue} ${operator === "*" ? "×" : operator === "/" ? "÷" : operator} ${display} =`);
    setDisplay(resultStr);
    setOperator(null);
    setPrevValue(null);
    setWaitingForOperand(true);
  }, [display, operator, prevValue]);

  const handleButton = useCallback((btn: CalcButton) => {
    switch (btn.type) {
      case "clear": handleClear(); break;
      case "number": handleNumber(btn.value); break;
      case "decimal": handleDecimal(); break;
      case "negate": handleNegate(); break;
      case "percent": handlePercent(); break;
      case "operator": handleOperator(btn.value); break;
      case "equals": handleEquals(); break;
    }
  }, [handleClear, handleNumber, handleDecimal, handleNegate, handlePercent, handleOperator, handleEquals]);

  const getButtonClass = (btn: CalcButton): string => {
    const base =
      "flex items-center justify-center rounded-full font-medium text-xl cursor-pointer select-none transition-all duration-100 active:scale-95 shadow-sm";

    if (btn.wide) {
      return `${base} col-span-2 pl-8 justify-start`;
    }

    switch (btn.type) {
      case "equals":
        return `${base} bg-orange-400 hover:bg-orange-300 text-white`;
      case "operator":
        return `${base} bg-orange-500 hover:bg-orange-400 text-white`;
      case "clear":
      case "negate":
      case "percent":
        return `${base} bg-gray-400 hover:bg-gray-300 text-gray-900 dark:bg-gray-600 dark:hover:bg-gray-500 dark:text-white`;
      default:
        return `${base} bg-gray-700 hover:bg-gray-600 text-white dark:bg-gray-800 dark:hover:bg-gray-700`;
    }
  };

  const activeOpClass = (op: string) =>
    operator === op && waitingForOperand
      ? "bg-white text-orange-500 hover:bg-gray-100"
      : "";

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
      <div className="w-full max-w-xs">
        <div
          className="bg-black/80 backdrop-blur-md rounded-3xl overflow-hidden shadow-2xl"
          style={{ border: "1px solid rgba(255,255,255,0.1)" }}
        >
          <div className="px-6 pt-8 pb-4 text-right">
            <div className="text-gray-400 text-sm h-5 mb-1 truncate">{expression}</div>
            <div
              className={`text-white font-light tracking-tight transition-all duration-150 ${getFontSize(formatDisplay(display))}`}
            >
              {display === "Error" ? "Error" : formatDisplay(display)}
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 px-4 pb-6 pt-2">
            {buttons.map((btn) => (
              <button
                key={btn.label}
                className={`h-16 ${getButtonClass(btn)} ${
                  ["operator", "equals"].includes(btn.type) ? activeOpClass(btn.value) : ""
                }`}
                onClick={() => handleButton(btn)}
                aria-label={btn.label}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-gray-600 text-xs mt-4">Calculator</p>
      </div>
    </div>
  );
}

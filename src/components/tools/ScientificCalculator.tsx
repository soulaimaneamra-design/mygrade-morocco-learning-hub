import { useMemo, useState } from "react";
import { History, RotateCcw } from "lucide-react";

type HistoryItem = { expression: string; result: number };

class ExpressionParser {
  private index = 0;
  constructor(private text: string) {}

  parse(): number {
    const value = this.expression();
    if (this.index !== this.text.length) throw new Error("عبارة غير صالحة");
    return value;
  }

  private expression(): number {
    let value = this.term();
    while (true) {
      if (this.consume("+")) value += this.term();
      else if (this.consume("-")) value -= this.term();
      else return value;
    }
  }

  private term(): number {
    let value = this.power();
    while (true) {
      if (this.consume("*")) value *= this.power();
      else if (this.consume("/")) {
        const divisor = this.power();
        if (divisor === 0) throw new Error("القسمة على صفر");
        value /= divisor;
      } else if (this.consume("%")) value %= this.power();
      else return value;
    }
  }

  private power(): number {
    let value = this.factor();
    if (this.consume("^")) value = Math.pow(value, this.power());
    return value;
  }

  private factor(): number {
    this.skipSpace();
    if (this.consume("+")) return this.factor();
    if (this.consume("-")) return -this.factor();
    if (this.consume("(")) {
      const value = this.expression();
      if (!this.consume(")")) throw new Error("أقواس ناقصة");
      return value;
    }
    if (this.consume("√")) return Math.sqrt(this.factor());
    const functions: Record<string, (value: number) => number> = {
      sin: Math.sin, cos: Math.cos, tan: Math.tan, log: Math.log10, ln: Math.log,
    };
    for (const name of Object.keys(functions)) {
      if (this.text.startsWith(name, this.index)) {
        this.index += name.length;
        if (this.consume("(")) {
          const value = this.expression();
          if (!this.consume(")")) throw new Error("أقواس ناقصة");
          return functions[name](value);
        }
      }
    }
    if (this.consume("π")) return Math.PI;
    if (this.consume("e")) return Math.E;
    this.skipSpace();
    const start = this.index;
    while (/[0-9.]/.test(this.text[this.index] ?? "")) this.index++;
    if (start === this.index) throw new Error("أدخل قيمة");
    const value = Number(this.text.slice(start, this.index));
    if (!Number.isFinite(value)) throw new Error("قيمة غير صالحة");
    return value;
  }

  private consume(value: string): boolean {
    this.skipSpace();
    if (this.text.startsWith(value, this.index)) {
      this.index += value.length;
      return true;
    }
    return false;
  }

  private skipSpace(): void {
    while (/\s/.test(this.text[this.index] ?? "")) this.index++;
  }
}

export function ScientificCalculator({ compact = false }: { compact?: boolean }) {
  const [expression, setExpression] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<HistoryItem[]>([]);

  const preview = useMemo(() => {
    if (!expression.trim()) return null;
    try { return new ExpressionParser(expression).parse(); } catch { return null; }
  }, [expression]);

  const append = (value: string) => setExpression((current) => current + value);
  const calculate = () => {
    setError(null);
    try {
      const result = new ExpressionParser(expression).parse();
      setHistory((items) => [{ expression, result }, ...items].slice(0, 20));
      setExpression(String(Number(result.toPrecision(12))));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "تعذّر الحساب");
    }
  };

  const keys = [
    ["sin(", "cos(", "tan(", "log("],
    ["ln(", "√(", "(", ")"],
    ["π", "e", "^", "%"],
  ];
  return (
    <div className={compact ? "space-y-3" : "space-y-4"}>
      <div className="rounded-2xl border bg-card p-4 text-end shadow-soft">
        <input
          aria-label="التعبير الرياضي"
          dir="ltr"
          value={expression}
          onChange={(event) => setExpression(event.target.value)}
          placeholder="0"
          className="h-14 w-full bg-transparent text-end font-mono text-3xl outline-none"
        />
        <div className="mt-1 min-h-5 text-sm text-muted-foreground" dir="ltr">
          {error ? <span className="text-destructive">{error}</span> : preview !== null ? `= ${preview}` : ""}
        </div>
      </div>
      <div className="grid grid-cols-4 gap-2">
        {keys.flat().map((key) => (
          <button key={key} type="button" onClick={() => append(key)} className="h-11 rounded-xl border bg-card text-sm font-semibold hover:bg-primary-soft">{key}</button>
        ))}
        {["7","8","9","/","4","5","6","*","1","2","3","-","0",".","⌫","+"].map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => key === "⌫" ? setExpression((current) => current.slice(0, -1)) : append(key)}
            className={`h-12 rounded-xl text-base font-semibold ${key === "+" || key === "-" || key === "*" || key === "/" ? "bg-primary-soft text-primary" : "border bg-card"}`}
          >{key}</button>
        ))}
        <button type="button" onClick={() => setExpression("")} className="col-span-2 h-12 rounded-xl border bg-card"><RotateCcw className="mx-auto size-4" /></button>
        <button type="button" onClick={calculate} className="col-span-2 h-12 rounded-xl bg-primary text-lg font-bold text-primary-foreground">=</button>
      </div>
      {history.length ? (
        <div className="rounded-2xl border bg-card p-4">
          <div className="mb-2 flex items-center gap-2 text-sm font-semibold"><History className="size-4" /> السجل</div>
          <div className="max-h-40 space-y-2 overflow-auto">
            {history.map((item, index) => (
              <button key={`${item.expression}-${index}`} type="button" onClick={() => setExpression(item.expression)} className="flex w-full items-center justify-between rounded-lg bg-muted/50 px-3 py-2 text-xs" dir="ltr">
                <span>{item.expression}</span><span className="font-bold">= {Number(item.result.toPrecision(12))}</span>
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}

import { Fragment } from "react";

// The export marks emphasis as **bold** and signed changes as {+0.58%}; this renders both.
export function Rich({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*|\{[^}]+\})/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("**") && p.endsWith("**")) {
          return (
            <strong key={i} className="font-semibold text-ink">
              {p.slice(2, -2)}
            </strong>
          );
        }
        if (p.startsWith("{") && p.endsWith("}")) {
          const v = p.slice(1, -1);
          const tone = /^[-−]/.test(v) ? "text-down" : /^\+/.test(v) && !/^\+0(\.0+)?%?$/.test(v) ? "text-up" : "text-ink-2";
          return (
            <span key={i} className={`num ${tone}`}>
              {v.replace(/^-/, "−")}
            </span>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}

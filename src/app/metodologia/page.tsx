import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_CONFIG } from "@/config/brand";

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-bold text-black">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="border border-black bg-neutral-100 px-1 py-0.5 font-mono text-[12px] text-black"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return (
        <em key={i} className="italic">
          {part.slice(1, -1)}
        </em>
      );
    }
    return part;
  });
}

export default async function MethodologyPage() {
  const filePath = path.join(process.cwd(), "docs", "METODOLOGIA.md");
  const raw = await readFile(filePath, "utf-8");

  const content = raw.replace(/^---[\s\S]*?---\s*/, "");
  const lines = content.split("\n");

  const elements: React.ReactNode[] = [];
  let tableRows: string[][] = [];
  let keyCounter = 0;

  const flushTable = () => {
    if (tableRows.length === 0) return;
    const [header, ...body] = tableRows;
    elements.push(
      <div
        key={`tbl-${keyCounter++}`}
        className="my-6 overflow-x-auto border border-black"
      >
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-black text-[11px] font-bold uppercase tracking-widest text-white">
            <tr>
              {header.map((cell, i) => (
                <th key={i} className="border-r border-white/20 px-4 py-3 last:border-r-0">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black bg-white">
            {body.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td
                    key={cIdx}
                    className="border-r border-black px-4 py-3 align-top last:border-r-0"
                  >
                    {renderInlineMarkdown(cell)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
    tableRows = [];
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line
        .slice(1, -1)
        .split("|")
        .map((c) => c.trim());
      if (cells.every((c) => /^:?-+:?$/.test(c))) continue;
      tableRows.push(cells);
      continue;
    } else {
      flushTable();
    }

    if (!line || line === "---") continue;

    if (line.startsWith("# ")) {
      elements.push(
        <h1
          key={keyCounter++}
          className="text-4xl font-black uppercase leading-[0.9] tracking-[-0.04em] sm:text-5xl"
        >
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={keyCounter++}
          className="mt-10 border-t border-black pt-6 text-2xl font-black uppercase tracking-tight"
        >
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={keyCounter++}
          className="mt-6 text-xs font-bold uppercase tracking-widest"
        >
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith("* ") || /^\d+\.\s/.test(line)) {
      const clean = line.replace(/^(\*|\d+\.)\s+/, "");
      elements.push(
        <p
          key={keyCounter++}
          className="ml-4 border-l-2 border-black pl-4 text-sm leading-relaxed"
        >
          {renderInlineMarkdown(clean)}
        </p>
      );
    } else {
      elements.push(
        <p key={keyCounter++} className="text-sm leading-relaxed">
          {renderInlineMarkdown(line)}
        </p>
      );
    }
  }
  flushTable();

  return (
    <article className="grid grid-cols-1 md:grid-cols-12">
      <div className="border-b border-black px-4 py-6 md:col-span-3 md:border-b-0 md:border-r md:px-6">
        <div className="text-xs font-bold uppercase tracking-widest">
          04 / METODOLOGÍA
        </div>
        <div className="mt-4 text-[11px] font-bold uppercase tracking-widest text-neutral-500">
          {BRAND_CONFIG.name}®
          <br />
          DOCS/METODOLOGIA.MD
        </div>
      </div>
      <div className="space-y-4 px-4 py-8 md:col-span-9 md:px-10 md:py-12">
        {elements}
      </div>
    </article>
  );
}

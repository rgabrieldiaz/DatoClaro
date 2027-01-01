import { readFile } from "node:fs/promises";
import path from "node:path";
import { BRAND_CONFIG } from "@/config/brand";

function renderInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`|\*[^*]+\*)/g);
  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={i} className="font-semibold text-[#111827]">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={i}
          className="rounded border border-[#E5E7EB] bg-[#F9F9F7] px-1 py-0.5 font-mono text-[12px] text-[#0F766E]"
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

  // Remueve frontmatter YAML si existe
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
        className="my-5 overflow-x-auto rounded-lg border border-[#E5E7EB]"
      >
        <table className="w-full border-collapse text-left text-xs sm:text-sm">
          <thead className="bg-[#F9F9F7] font-mono text-[11px] uppercase tracking-wider text-[#4B5563]">
            <tr>
              {header.map((cell, i) => (
                <th
                  key={i}
                  className="border-b border-[#E5E7EB] px-4 py-3 font-semibold"
                >
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E5E7EB] bg-white">
            {body.map((row, rIdx) => (
              <tr key={rIdx}>
                {row.map((cell, cIdx) => (
                  <td key={cIdx} className="px-4 py-3 align-top text-[#4B5563]">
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
          className="font-serif text-3xl font-semibold text-[#111827] sm:text-4xl"
        >
          {line.slice(2)}
        </h1>
      );
    } else if (line.startsWith("## ")) {
      elements.push(
        <h2
          key={keyCounter++}
          className="mt-10 border-t border-[#E5E7EB] pt-6 font-serif text-2xl font-semibold text-[#111827]"
        >
          {line.slice(3)}
        </h2>
      );
    } else if (line.startsWith("### ")) {
      elements.push(
        <h3
          key={keyCounter++}
          className="mt-6 font-mono text-xs font-semibold uppercase tracking-wider text-[#0F766E]"
        >
          {line.slice(4)}
        </h3>
      );
    } else if (line.startsWith("* ") || /^\d+\.\s/.test(line)) {
      const clean = line.replace(/^(\*|\d+\.)\s+/, "");
      elements.push(
        <p
          key={keyCounter++}
          className="ml-4 border-l border-[#E5E7EB] pl-4 text-sm leading-relaxed text-[#4B5563]"
        >
          {renderInlineMarkdown(clean)}
        </p>
      );
    } else {
      elements.push(
        <p
          key={keyCounter++}
          className="text-sm leading-relaxed text-[#4B5563] sm:text-[15px]"
        >
          {renderInlineMarkdown(line)}
        </p>
      );
    }
  }
  flushTable();

  return (
    <article className="mx-auto max-w-3xl space-y-4 rounded-lg border border-[#E5E7EB] bg-white p-6 sm:p-10">
      <div className="mb-2 flex items-center justify-between border-b border-[#E5E7EB] pb-4 font-mono text-[11px] uppercase tracking-wider text-[#4B5563]">
        <span>{BRAND_CONFIG.name} · Documento Vivo</span>
        <span>docs/METODOLOGIA.md</span>
      </div>
      {elements}
    </article>
  );
}

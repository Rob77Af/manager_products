"use client";

import React from "react";
import Link from "next/link";
import { slugifyHeading } from "@/lib/manuals-catalog";

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

function renderInline(text: string): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const tokenRegex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let key = 0;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }

    const token = match[0];
    if (token.startsWith("**") && token.endsWith("**")) {
      nodes.push(
        <strong key={key++} className="font-semibold text-zinc-100">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith("*") && token.endsWith("*") && !token.startsWith("**")) {
      nodes.push(
        <em key={key++} className="italic text-zinc-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith("`") && token.endsWith("`")) {
      nodes.push(
        <code
          key={key++}
          className="bg-zinc-950 border border-zinc-800 px-1.5 py-0.5 text-xs font-mono text-indigo-300"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith("[")) {
      const linkMatch = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(token);
      if (linkMatch) {
        const [, label, href] = linkMatch;
        if (href.startsWith("/")) {
          nodes.push(
            <Link
              key={key++}
              href={href}
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              {label}
            </Link>
          );
        } else if (isSafeHttpUrl(href)) {
          nodes.push(
            <a
              key={key++}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-400 underline hover:text-indigo-300"
            >
              {label}
            </a>
          );
        } else {
          nodes.push(
            <span key={key++} className="text-zinc-200">
              {label}
            </span>
          );
        }
      } else {
        nodes.push(token);
      }
    } else {
      nodes.push(token);
    }

    lastIndex = tokenRegex.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }

  return nodes;
}

function parseTableRow(line: string): string[] {
  return line
    .trim()
    .replace(/^\|/, "")
    .replace(/\|$/, "")
    .split("|")
    .map((cell) => cell.trim());
}

function isTableSeparator(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes("|")) return false;
  return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(trimmed);
}

export function ManualMarkdownViewer({ markdown }: { markdown: string }) {
  const lines = markdown.replace(/\r\n/g, "\n").split("\n");
  const blocks: React.ReactNode[] = [];
  const usedIds = new Map<string, number>();

  let blockKey = 0;
  let i = 0;

  function nextHeadingId(rawText: string): string {
    const clean = rawText.replace(/`([^`]+)`/g, "$1").replace(/\*\*([^*]+)\*\*/g, "$1");
    const baseId = slugifyHeading(clean) || `sec-${blockKey}`;
    const count = usedIds.get(baseId) ?? 0;
    usedIds.set(baseId, count + 1);
    return count === 0 ? baseId : `${baseId}-${count + 1}`;
  }

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      i++;
      continue;
    }

    // Fenced code block
    if (line.startsWith("```")) {
      const codeLines: string[] = [];
      i++;
      while (i < lines.length && !lines[i].trim().startsWith("```")) {
        codeLines.push(lines[i]);
        i++;
      }
      i++; // skip closing fence
      blocks.push(
        <pre
          key={blockKey++}
          className="overflow-x-auto border border-zinc-800 bg-zinc-950 p-4 text-xs font-mono text-zinc-200 leading-relaxed"
        >
          <code>{codeLines.join("\n")}</code>
        </pre>
      );
      continue;
    }

    // Horizontal rule
    if (/^-{3,}$/.test(line) || /^\*{3,}$/.test(line)) {
      blocks.push(<hr key={blockKey++} className="border-zinc-800/80 my-4" />);
      i++;
      continue;
    }

    // Headings
    if (line.startsWith("# ")) {
      // Skip duplicate H1 because page header already renders the manual title
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      const text = line.slice(3).trim();
      const id = nextHeadingId(text);
      blocks.push(
        <h2
          key={blockKey++}
          id={id}
          className="scroll-mt-6 text-lg font-bold text-zinc-100 pt-5 pb-1 border-b border-zinc-800/80"
        >
          {renderInline(text)}
        </h2>
      );
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      const text = line.slice(4).trim();
      const id = nextHeadingId(text);
      blocks.push(
        <h3
          key={blockKey++}
          id={id}
          className="scroll-mt-6 text-base font-semibold text-indigo-200 pt-3"
        >
          {renderInline(text)}
        </h3>
      );
      i++;
      continue;
    }

    // Blockquote
    if (line.startsWith("> ")) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith("> ")) {
        quoteLines.push(lines[i].trim().slice(2));
        i++;
      }
      blocks.push(
        <blockquote
          key={blockKey++}
          className="border-l-2 border-indigo-500 bg-indigo-500/5 px-4 py-3 text-sm text-zinc-200 space-y-1"
        >
          {quoteLines.map((ql, idx) => (
            <p key={idx} className="leading-relaxed">
              {renderInline(ql)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // Table
    if (
      line.includes("|") &&
      i + 1 < lines.length &&
      isTableSeparator(lines[i + 1])
    ) {
      const headers = parseTableRow(line);
      i += 2; // skip header + separator
      const rows: string[][] = [];
      while (i < lines.length && lines[i].trim().includes("|") && lines[i].trim() !== "") {
        rows.push(parseTableRow(lines[i]));
        i++;
      }
      blocks.push(
        <div key={blockKey++} className="overflow-x-auto border border-zinc-800 bg-zinc-900/40">
          <table className="w-full text-left text-sm">
            <thead className="bg-zinc-900/90 border-b border-zinc-800 text-xs uppercase tracking-wider text-zinc-400">
              <tr>
                {headers.map((h, idx) => (
                  <th key={idx} className="px-3.5 py-2.5 font-semibold">
                    {renderInline(h)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800/80 text-zinc-300">
              {rows.map((row, rIdx) => (
                <tr key={rIdx} className="hover:bg-zinc-900/60">
                  {headers.map((_, cIdx) => (
                    <td key={cIdx} className="px-3.5 py-2.5 align-top leading-relaxed">
                      {renderInline(row[cIdx] ?? "")}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ""));
        i++;
      }
      blocks.push(
        <ul key={blockKey++} className="list-disc pl-5 space-y-1.5 text-sm text-zinc-300">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length) {
        const trimmed = lines[i].trim();
        if (/^\d+\.\s+/.test(trimmed)) {
          items.push(trimmed.replace(/^\d+\.\s+/, ""));
          i++;
        } else if (/^[-*]\s+/.test(trimmed) && items.length > 0) {
          // Sub-bullet attached to the current numbered step
          items[items.length - 1] += `\n• ${trimmed.replace(/^[-*]\s+/, "")}`;
          i++;
        } else {
          break;
        }
      }
      blocks.push(
        <ol key={blockKey++} className="list-decimal pl-5 space-y-2 text-sm text-zinc-300">
          {items.map((item, idx) => {
            const parts = item.split("\n");
            return (
              <li key={idx} className="leading-relaxed">
                {renderInline(parts[0])}
                {parts.length > 1 && (
                  <div className="mt-1.5 space-y-1 pl-2 text-zinc-400">
                    {parts.slice(1).map((sub, sIdx) => (
                      <p key={sIdx}>{renderInline(sub)}</p>
                    ))}
                  </div>
                )}
              </li>
            );
          })}
        </ol>
      );
      continue;
    }

    // Default paragraph
    blocks.push(
      <p key={blockKey++} className="text-sm text-zinc-300 leading-relaxed">
        {renderInline(line)}
      </p>
    );
    i++;
  }

  return <article className="space-y-3.5">{blocks}</article>;
}

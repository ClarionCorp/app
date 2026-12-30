import { motion } from "framer-motion"
import { InfoIcon, WarningIcon } from "@phosphor-icons/react"
import { ReactNode } from "react"
import { openUrl } from "@tauri-apps/plugin-opener"
import { PolicyBlock, PolicyDocument } from "../types/appAPI"

function Block({ block }: { block: PolicyBlock }) {
  switch (block.type) {
    case "paragraph":
      return (
        <p className="leading-relaxed text-char/80">
          <InlineText text={block.text} />
        </p>
      )

    case "list": {
      const ListTag = block.ordered ? "ol" : "ul"
      return (
        <ListTag
          className={`space-y-1.5 pl-5 text-char/80 marker:text-char/40 ${
            block.ordered ? "list-decimal" : "list-disc"
          }`}
        >
          {block.items.map((item, i) => (
            <li key={i} className="pl-1 leading-relaxed">
              <InlineText text={item} />
            </li>
          ))}
        </ListTag>
      )
    }

    case "table":
      return (
        <div className="overflow-x-auto rounded-lg border border-char/10">
          <table className="w-full text-left text-sm">
            <thead className="bg-char/5">
              <tr>
                {block.columns.map((col) => (
                  <th key={col} className="px-3 py-2 font-semibold text-char">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r} className="border-t border-char/10">
                  {row.map((cell, c) => (
                    <td key={c} className="px-3 py-2 align-top text-char/80">
                      <InlineText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )

    case "callout": {
      const warning = block.tone === "warning"
      const Icon = warning ? WarningIcon : InfoIcon
      return (
        <div
          className={`flex gap-3 rounded-lg border px-4 py-3 ${
            warning
              ? "border-amber-500/30 bg-amber-500/10 text-amber-100"
              : "border-sky-500/30 bg-sky-500/10 text-sky-100"
          }`}
        >
          <Icon
            size={20}
            weight="fill"
            className={`mt-0.5 shrink-0 ${warning ? "text-amber-400" : "text-sky-400"}`}
          />
          <p className="leading-relaxed">
            <InlineText text={block.text} />
          </p>
        </div>
      )
    }
  }
}

interface PolicyViewProps {
  policy: PolicyDocument
  className?: string
}

export function PolicyView({ policy, className = "" }: PolicyViewProps) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: "easeOut" }}
      className={`space-y-8 text-sm text-char ${className}`}
    >
      {policy.sections.map((section) => (
        <section key={section.id} id={`policy-${section.id}`} className="scroll-mt-6 space-y-3">
          <h2 className="text-lg font-semibold text-char">{section.title}</h2>
          {section.blocks.map((block, i) => (
            <Block key={i} block={block} />
          ))}
        </section>
      ))}
    </motion.article>
  )
}

function InlineText({ text }: { text: string }) {
  const TOKEN = /\*\*(.+?)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g
  const nodes: ReactNode[] = []
  let last = 0

  for (const match of text.matchAll(TOKEN)) {
    const index = match.index ?? 0
    if (index > last) nodes.push(text.slice(last, index))

    const [, bold, label, href] = match
    if (bold !== undefined) {
      nodes.push(
        <strong key={index} className="font-semibold text-char">
          {bold}
        </strong>,
      )
    } else if (label !== undefined && href !== undefined) {
      nodes.push(
        <a
          key={index}
          onClick={() => openUrl(href)}
          className="text-sky-400 underline decoration-sky-400/40 underline-offset-2 hover:decoration-sky-400 cursor-pointer"
        >
          {label}
        </a>,
      )
    }

    last = index + match[0].length
  }

  if (last < text.length) nodes.push(text.slice(last))

  return <>{nodes}</>
}
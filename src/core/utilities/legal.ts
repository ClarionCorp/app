// legal api parsing

import type { PolicyBlock, PolicyDocument, PolicySection, PolicySource } from "../../types/appAPI"
import { AiMiAPI } from "../constants"
import { bundledPrivacy } from "../objects/legal"


type Obj = Record<string, unknown>

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === "string"
const isStrArr = (v: unknown): v is string[] => Array.isArray(v) && v.every(isStr)

function parseBlock(v: unknown): PolicyBlock | null {
  if (!isObj(v)) return null

  switch (v.type) {
    case "paragraph":
      return isStr(v.text) ? { type: "paragraph", text: v.text } : null

    case "list": {
      const ordered = v.ordered
      if (!isStrArr(v.items)) return null
      if (ordered !== undefined && typeof ordered !== "boolean") return null
      return { type: "list", ordered, items: v.items }
    }

    case "table": {
      const rows = v.rows
      if (!isStrArr(v.columns)) return null
      if (!Array.isArray(rows) || !rows.every(isStrArr)) return null
      return { type: "table", columns: v.columns, rows }
    }

    case "callout": {
      const tone = v.tone
      if (!isStr(v.text)) return null
      if (tone !== "info" && tone !== "warning") return null
      return { type: "callout", tone, text: v.text }
    }

    default:
      return null
  }
}

function parseSection(v: unknown): PolicySection | null {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.title) || !Array.isArray(v.blocks)) return null

  const blocks: PolicyBlock[] = []
  for (const raw of v.blocks) {
    const block = parseBlock(raw)
    if (!block) return null
    blocks.push(block)
  }

  return { id: v.id, title: v.title, blocks }
}

export function parsePolicy(v: unknown): PolicyDocument | null {
  if (!isObj(v)) return null

  const { id, version, effectiveDate, requiresReaccept, changeSummary, contact, sections } = v

  if (id !== "privacy" && id !== "terms") return null
  if (typeof version !== "number" || !Number.isInteger(version)) return null
  if (!isStr(effectiveDate) || Number.isNaN(Date.parse(effectiveDate))) return null
  if (typeof requiresReaccept !== "boolean") return null
  if (changeSummary !== undefined && !isStr(changeSummary)) return null
  if (!isObj(contact) || !isStr(contact.email) || !isStr(contact.discord)) return null
  if (!Array.isArray(sections)) return null

  const parsedSections: PolicySection[] = []
  for (const raw of sections) {
    const section = parseSection(raw)
    if (!section) return null
    parsedSections.push(section)
  }

  return {
    id,
    version,
    effectiveDate,
    requiresReaccept,
    changeSummary,
    contact: { email: contact.email, discord: contact.discord },
    sections: parsedSections,
  }
}

export async function loadPolicy(): Promise<{ policy: PolicyDocument; source: PolicySource }> {
  try {
    const res = await fetch(`${AiMiAPI}/v1/legal/${bundledPrivacy.id}`, {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const remote = parsePolicy(await res.json())
      if (remote && remote.id === bundledPrivacy.id && remote.version >= bundledPrivacy.version) {
        return { policy: remote, source: "remote" }
      }
    }
  } catch {
    // Offline or API down, fall through to the bundled copy
  }

  return { policy: bundledPrivacy, source: "bundled" }
}

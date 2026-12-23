import { Element, Root } from "hast"
import { toString } from "hast-util-to-string"
import { QuartzPluginData } from "../plugins/vfile"

// 근거의 종류 — 「지금 결론」의 라벨. 홈·문서 목록·미리보기가 같은 색 점을 쓴다
export const KINDS = {
  rule: ["공식 규칙", "플랫폼·제조사·정부의 원문"],
  observed: ["관측·추정", "데이터·설문·분석가 집계"],
  view: ["해석", "이 위키의 판단"],
} as const
export type Kind = keyof typeof KINDS

export interface Verdict {
  slug: string
  title: string
  date: string
  anchor: string
  claims: { kind: Kind; text: string }[]
}

const isEl = (n: { type: string }): n is Element => n.type === "element"
const hasClass = (n: Element, name: string) =>
  [n.properties.className].flat().some((c) => c === name)

function find(node: Element | Root, test: (n: Element) => boolean): Element | undefined {
  for (const child of node.children) {
    if (!isEl(child)) continue
    const hit = test(child) ? child : find(child, test)
    if (hit) return hit
  }
}

function readVerdict(file: QuartzPluginData): Verdict | undefined {
  const box = file.htmlAst?.children.find((n): n is Element => isEl(n) && hasClass(n, "verdict"))
  const heading = box && find(box, (n) => n.tagName === "h2")
  const list = box && find(box, (n) => n.tagName === "ol")
  if (!heading || !list) return
  const claims: Verdict["claims"] = []
  for (const li of list.children) {
    if (!isEl(li)) continue
    const badge = find(li, (n) => hasClass(n, "verdict-badge"))
    const kind = badge && (Object.keys(KINDS) as Kind[]).find((k) => hasClass(badge, k))
    const claim = find(li, (n) => n.tagName === "strong")
    if (kind && claim) claims.push({ kind, text: toString(claim).trim() })
  }
  // 라벨이 없는 블록은 근거의 종류를 알 수 없으므로 쓰지 않는다
  if (claims.length === 0) return
  return {
    slug: file.slug!,
    title: file.frontmatter?.title ?? file.slug!,
    date: toString(heading).match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? "",
    anchor: String(heading.properties.id ?? ""),
    claims,
  }
}

const cache = new WeakMap<QuartzPluginData[], Verdict[]>()

// 기준일이 최근인 문서부터
export function getVerdicts(allFiles: QuartzPluginData[]): Verdict[] {
  let verdicts = cache.get(allFiles)
  if (!verdicts) {
    verdicts = allFiles
      .map(readVerdict)
      .filter((v) => v !== undefined)
      .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title))
    cache.set(allFiles, verdicts)
  }
  return verdicts
}

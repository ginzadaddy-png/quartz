import { Element, Root } from "hast"
import { toString } from "hast-util-to-string"
import { visit } from "unist-util-visit"
import { QuartzPluginData } from "../plugins/vfile"
import { getVerdicts, Kind } from "./verdicts"

// 분류별 문서 목록. 원본은 wiki/{분류}/all.md의 표이고, 목록 단·홈·전체 목록이 함께 쓴다.
export const SECTIONS = [
  ["concepts", "개념"],
  ["comparisons", "비교 분석"],
  ["reports", "보고서"],
  ["sources", "소스"],
  ["entities", "엔티티"],
  ["decisions", "결정·가설"],
] as const

export type Section = (typeof SECTIONS)[number][0]
export interface DocItem {
  slug: string
  title: string
  desc: string
  group: string
  // 「지금 결론」이 있는 문서만 — 결론마다 근거의 종류 하나
  marks?: Kind[]
}

export const sectionOf = (slug: string) => SECTIONS.find(([key]) => slug.startsWith(key + "/"))
export const isDocPage = (slug: string) =>
  !!sectionOf(slug) && !slug.endsWith("/all") && !slug.endsWith("/index")

const NO_DATE = "날짜 없음"
const cache = new WeakMap<QuartzPluginData[], Map<Section, DocItem[]>>()

function linkedSlug(row: Element, section: Section): string | undefined {
  let found: string | undefined
  visit(row, "element", (node: Element) => {
    if (node.tagName !== "a") return
    const { href, ...rest } = node.properties
    const slug = rest["data-slug"]
    if (typeof slug === "string" && slug.startsWith(section + "/")) found = slug
    // 보고서 표는 절대 주소로 링크한다. 슬라이드 파일(-deck.html)은 문서가 아니다
    const abs = String(href ?? "").match(new RegExp(`/quartz/(${section}/[\\w-]+)$`))
    if (abs) found = abs[1]
    if (found) return false
  })
  return found
}

function readSection(section: Section, tree: Root, titles: Map<string, string>): DocItem[] {
  const items: DocItem[] = []
  const seen = new Set<string>()
  let heading = ""
  visit(tree, "element", (node: Element) => {
    if (node.tagName === "h2") {
      heading = toString(node).trim()
      return
    }
    if (node.tagName !== "tr") return
    const cells = node.children.filter(
      (c): c is Element => c.type === "element" && c.tagName === "td",
    )
    const slug = cells.length > 1 ? linkedSlug(node, section) : undefined
    if (!slug || seen.has(slug) || !titles.has(slug)) return
    seen.add(slug)

    let title = titles.get(slug)!
    let desc = toString(cells[1]).trim()
    let group = heading
    if (section === "concepts" || section === "comparisons" || section === "decisions") {
      // "라벨 — 부연"
      const at = desc.indexOf(" — ")
      title = at < 0 ? desc : desc.slice(0, at)
      desc = at < 0 ? "" : desc.slice(at + 3)
    }
    if (section === "sources") {
      // "매체 — 제목 — 요약"
      desc = desc.split(" — ").slice(2).join(" — ") || desc
      const month = toString(cells[cells.length - 1]).match(/(\d{4})-(\d{2})/)
      group = month ? `${month[1]}년 ${Number(month[2])}월` : NO_DATE
    }
    if (section === "decisions") {
      group = ""
      desc = [desc, ...cells.slice(2, 4).map((c) => toString(c).trim())].filter(Boolean).join(" · ")
    }
    if (section === "reports") {
      group = ""
      title = title.replace(/ — (슬라이드|분석 보고서)$/, "")
    }
    items.push({ slug, title, desc, group })
  })
  return items
}

export function getCatalog(allFiles: QuartzPluginData[]): Map<Section, DocItem[]> {
  let catalog = cache.get(allFiles)
  if (!catalog) {
    const titles = new Map(allFiles.map((f) => [f.slug as string, f.frontmatter?.title ?? ""]))
    catalog = new Map()
    for (const [section] of SECTIONS) {
      const page = allFiles.find((f) => f.slug === `${section}/all`)
      catalog.set(section, page?.htmlAst ? readSection(section, page.htmlAst, titles) : [])
    }
    for (const { slug, claims } of getVerdicts(allFiles)) {
      const item = catalog.get(sectionOf(slug)?.[0]!)?.find((i) => i.slug === slug)
      if (item) item.marks = claims.map((c) => c.kind)
    }
    cache.set(allFiles, catalog)
  }
  return catalog
}

// 같은 묶음이 흩어져 있어도 한 번만 나오게 모은다. 날짜 없는 소스는 맨 뒤로
export function groupItems(items: DocItem[]): [string, DocItem[]][] {
  const groups = new Map<string, DocItem[]>()
  for (const item of items) {
    const list = groups.get(item.group)
    if (list) list.push(item)
    else groups.set(item.group, [item])
  }
  const undated = groups.get(NO_DATE)
  if (undated) {
    groups.delete(NO_DATE)
    groups.set(NO_DATE, undated)
  }
  return [...groups]
}

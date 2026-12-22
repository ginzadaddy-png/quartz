import { Element, ElementContent, Root } from "hast"
import { toString } from "hast-util-to-string"
import { slug as anchor } from "github-slugger"
import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug, resolveRelative } from "./path"
import { DocItem, getCatalog, groupItems, Section, SECTIONS, sectionOf } from "./catalog"

// 홈과 전체 목록(all)을 앱 화면으로 다시 배치한다. md 원본(pill-grid·표)은 그대로 둔다.
const h = (
  tagName: string,
  properties: Element["properties"],
  children: (ElementContent | string)[] = [],
): Element => ({
  type: "element",
  tagName,
  properties,
  children: children.map((c) => (typeof c === "string" ? { type: "text", value: c } : c)),
})

const link = (from: string, to: string, className: string, children: (Element | string)[]) => {
  const [slug, hash] = to.split("#")
  return h(
    "a",
    {
      href: resolveRelative(from as FullSlug, slug as FullSlug) + (hash ? `#${hash}` : ""),
      className: ["internal", className],
      "data-slug": slug,
      "data-no-popover": "true",
    },
    children,
  )
}

const itemLink = (from: string, item: DocItem, className: string) =>
  link(from, item.slug, className, [
    h("span", { className: ["doc-title"] }, [item.title]),
    ...(item.desc ? [h("span", { className: ["doc-desc"] }, [item.desc])] : []),
  ])

const rows = (from: string, items: DocItem[]) =>
  h(
    "ul",
    { className: ["doc-rows"] },
    items.map((item) => h("li", {}, [itemLink(from, item, "doc-row")])),
  )

const isEl = (n: Root["children"][number], tag: string, className?: string): boolean =>
  n.type === "element" &&
  n.tagName === tag &&
  (!className || [n.properties.className].flat().includes(className))

function shapeCatalog(root: Root, slug: string, items: DocItem[]) {
  const intro = root.children.filter(
    (n) => isEl(n, "p") && !/^(←|총 \d+개)/.test(toString(n).trim()),
  )
  const label = sectionOf(slug)![1]
  root.children = [
    ...intro,
    h("p", { className: ["doc-count"] }, [`문서 ${items.length}개`]),
    h("input", {
      type: "search",
      className: ["doc-filter"],
      placeholder: `${label}에서 찾기`,
      "aria-label": `${label}에서 찾기`,
    }),
    ...groupItems(items).map(([group, list]) =>
      h("section", { className: ["doc-group"] }, [
        ...(group ? [h("h2", { id: anchor(group) }, [group])] : []),
        rows(slug, list),
      ]),
    ),
    h("p", { className: ["doc-empty"], hidden: true }, [
      "맞는 문서가 없습니다. 다른 낱말로 찾아보세요.",
    ]),
  ] as Root["children"]
}

function shapeHome(root: Root, slug: string, catalog: Map<Section, DocItem[]>) {
  const more = (to: string, text: string) =>
    h("p", { className: ["doc-more"] }, [link(slug, to, "doc-more-link", [text])])
  const out: Root["children"] = []
  let section: Section | undefined
  let tilesDone = false

  for (const node of root.children) {
    if (isEl(node, "hr")) continue
    if (isEl(node, "h2")) {
      const text = toString(node)
      section = SECTIONS.find(([, label]) => text.startsWith(label))?.[0]
      // 「규모」 앞에 새 소스를 끼운다
      const sources = catalog.get("sources") ?? []
      if (text.startsWith("규모") && sources.length > 0) {
        out.push(
          h("h2", { id: "새로-들어온-소스" }, ["새로 들어온 소스"]),
          rows(slug, sources.slice(0, 5)),
          more("changelog", "업데이트 소식 보기"),
        )
      }
    }

    const items = section ? catalog.get(section)! : []
    const isPills = isEl(node, "div", "pill-grid")
    if (!section || items.length === 0 || !(isPills || isEl(node, "h3"))) {
      out.push(node)
      continue
    }

    if (section === "concepts") {
      if (tilesDone) continue
      tilesDone = true
      const tiles = groupItems(items).map(([group, list]) =>
        link(slug, `concepts/all#${anchor(group)}`, "doc-card", [
          h("span", { className: ["doc-title"] }, [group]),
          h("span", { className: ["doc-desc"] }, [
            `${list
              .slice(0, 4)
              .map((i) => i.title)
              .join(", ")} 등 ${list.length}개`,
          ]),
        ]),
      )
      out.push(h("div", { className: ["doc-cards"] }, tiles))
      out.push(more("concepts/all", `개념 ${items.length}개 모두 보기`))
    } else if (section === "reports") {
      out.push(
        h(
          "div",
          { className: ["doc-cards"] },
          items.map((item) => itemLink(slug, item, "doc-card")),
        ),
      )
    } else {
      const label = SECTIONS.find(([key]) => key === section)![1]
      out.push(rows(slug, items.slice(0, 6)))
      if (items.length > 6) out.push(more(`${section}/all`, `${label} ${items.length}개 모두 보기`))
    }
  }
  root.children = out
}

export function shapeWikiPage(root: Root, slug: string, allFiles: QuartzPluginData[]) {
  const catalog = getCatalog(allFiles)
  if (slug === "index") return shapeHome(root, slug, catalog)
  const section = slug.endsWith("/all") ? sectionOf(slug)?.[0] : undefined
  const items = section && catalog.get(section)
  // 표를 읽지 못했으면 원래 표를 그대로 보여 준다
  if (section && items && items.length > 0) shapeCatalog(root, slug, items)
}

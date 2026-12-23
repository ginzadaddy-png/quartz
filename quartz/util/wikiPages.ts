import { Element, ElementContent, Root } from "hast"
import { toString } from "hast-util-to-string"
import { slug as anchor } from "github-slugger"
import { QuartzPluginData } from "../plugins/vfile"
import { FullSlug, resolveRelative } from "./path"
import { getVerdicts, Kind, KINDS, Verdict } from "./verdicts"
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

const dot = (kind: Kind) => h("i", { className: ["mark", kind] })

// 결론마다 점 하나 — 이 문서의 판단이 무엇에 기대는지 한눈에
const marks = (kinds: Kind[]) => {
  const label = (Object.keys(KINDS) as Kind[])
    .map((k) => [KINDS[k][0], kinds.filter((x) => x === k).length] as const)
    .filter(([, n]) => n > 0)
    .map(([name, n]) => `${name} ${n}`)
    .join(", ")
  return h(
    "span",
    { className: ["marks"], role: "img", ariaLabel: `지금 결론: ${label}`, title: label },
    kinds.map(dot),
  )
}

const itemLink = (from: string, item: DocItem, className: string) =>
  link(from, item.slug, className, [
    h("span", { className: ["doc-title"] }, [
      item.title,
      ...(item.marks ? [marks(item.marks)] : []),
    ]),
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

// 「보고서 (Reports)」처럼 같은 뜻을 두 번 적은 제목은 한국어만 보여 준다
function dropEnglish(heading: Element) {
  for (const c of heading.children) {
    if (c.type === "text") c.value = c.value.replace(/\s*\([A-Za-z ]+\)\s*$/, "")
  }
}

// 「질문 → 링크」 한 줄을 질문 칸과 답 칸으로 나눈다
function splitQuestions(list: Element) {
  for (const li of list.children) {
    if (li.type !== "element" || li.tagName !== "li") continue
    const at = li.children.findIndex((c) => c.type === "element" && c.tagName === "strong")
    if (at < 0) continue
    const answer = li.children.splice(at + 1)
    const first = answer[0]
    if (first?.type === "text") first.value = first.value.replace(/^\s*→\s*/, "")
    li.children.push(h("span", { className: ["answer"] }, answer))
  }
}

// 홈의 대표 영역 — 최근 결론을 근거의 종류와 함께 바로 읽게 한다
function findings(from: string, verdicts: Verdict[]): Element[] {
  return [
    h("h2", { id: "지금-결론" }, ["지금 결론"]),
    h(
      "ul",
      { className: ["mark-legend"] },
      (Object.keys(KINDS) as Kind[]).map((k) =>
        h("li", {}, [dot(k), h("b", {}, [KINDS[k][0]]), KINDS[k][1]]),
      ),
    ),
    ...verdicts.map((v) =>
      h("section", { className: ["finding"] }, [
        h("p", { className: ["finding-head"] }, [
          link(from, v.slug, "finding-doc", [v.title]),
          h("span", {}, [`${v.date} 기준`]),
        ]),
        h(
          "ol",
          {},
          v.claims.map((c) =>
            h("li", {}, [
              h("span", { className: ["finding-kind"] }, [dot(c.kind), KINDS[c.kind][0]]),
              link(from, `${v.slug}#${v.anchor}`, "finding-claim", [c.text]),
            ]),
          ),
        ),
      ]),
    ),
  ]
}

function shapeHome(
  root: Root,
  slug: string,
  catalog: Map<Section, DocItem[]>,
  verdicts: Verdict[],
) {
  const more = (to: string, text: string) =>
    h("p", { className: ["doc-more"] }, [link(slug, to, "doc-more-link", [text])])
  const out: Root["children"] = []
  let section: Section | undefined
  let tilesDone = false
  let questionsDone = false
  let findingsDone = false

  for (const node of root.children) {
    if (isEl(node, "hr")) continue
    if (isEl(node, "p") && /^Last updated /.test(toString(node))) {
      const date = toString(node).replace("Last updated ", "").trim()
      out.push(h("p", { className: ["home-updated"] }, [`${date} 갱신`]))
      continue
    }
    if (isEl(node, "ul") && !section && !questionsDone) {
      questionsDone = true
      splitQuestions(node as Element)
    }
    if (isEl(node, "h2")) {
      dropEnglish(node as Element)
      const text = toString(node)
      const before = section
      section = SECTIONS.find(([, label]) => text.startsWith(label))?.[0]
      // 「질문으로 찾기」 다음, 첫 분류 앞
      if (section && !before && !findingsDone && verdicts.length > 0) {
        findingsDone = true
        out.push(...findings(slug, verdicts.slice(0, 3)))
      }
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
      out.push(rows(slug, items))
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
  if (slug === "index") return shapeHome(root, slug, catalog, getVerdicts(allFiles))
  const section = slug.endsWith("/all") ? sectionOf(slug)?.[0] : undefined
  const items = section && catalog.get(section)
  // 표를 읽지 못했으면 원래 표를 그대로 보여 준다
  if (section && items && items.length > 0) shapeCatalog(root, slug, items)
}

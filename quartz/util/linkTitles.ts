import { Element, Root } from "hast"
import { visit } from "unist-util-visit"
import { QuartzPluginData } from "../plugins/vfile"

const cache = new WeakMap<QuartzPluginData[], Map<string, string>>()
const MAX = 48

// 단어 중간에서 자르지 않는다
function shorten(title: string) {
  if (title.length <= MAX) return title
  const cut = title.slice(0, MAX)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), MAX / 2)).replace(/[\s,:·—-]+$/, "")}…`
}

function titles(allFiles: QuartzPluginData[]) {
  let map = cache.get(allFiles)
  if (!map) {
    map = new Map()
    for (const f of allFiles) {
      const title = f.frontmatter?.title
      if (f.slug && title) map.set(f.slug, title)
    }
    cache.set(allFiles, map)
  }
  return map
}

// [[slug]]처럼 표시명 없이 쓴 링크는 파일 이름이 그대로 보인다. 문서 제목으로 바꿔 보여 준다.
// 전체 목록(all)은 옆 칸에 제목이 이미 있어 건너뛴다. 엔티티 목록만 제목 칸이 없다.
export function showLinkTitles(root: Root, slug: string, allFiles: QuartzPluginData[]) {
  if (slug.endsWith("/all") && slug !== "entities/all") return
  const map = titles(allFiles)
  visit(root, "element", (node: Element) => {
    if (node.tagName !== "a") return
    const target = node.properties["data-slug"]
    const child = node.children[0]
    if (typeof target !== "string" || node.children.length !== 1 || child.type !== "text") return
    if (child.value !== target.split("/").pop()) return
    const title = map.get(target)?.replace(/\s*\([^()]*\)$/, "")
    if (title) child.value = shorten(title)
  })
}

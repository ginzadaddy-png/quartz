import { getFullSlug, joinSegments } from "../../util/path"
import { Kind, KINDS } from "../../util/verdicts"

interface DocItem {
  slug: string
  title: string
  desc: string
  group: string
  marks?: Kind[]
}

const WIDE = window.matchMedia("(min-width: 1200px)")
const cache = new Map<string, DocItem[]>()
// 페이지를 옮겨도 목록의 스크롤과 찾던 말을 유지한다
const state = { section: "", scroll: 0, filter: "" }

const matches = (text: string, filter: string) =>
  filter
    .toLowerCase()
    .split(/\s+/)
    .every((word) => text.toLowerCase().includes(word))

function render(list: HTMLElement, items: DocItem[], current: string) {
  const body = list.querySelector(".doc-list-body")!
  const groups = new Map<string, DocItem[]>()
  for (const item of items) {
    if (state.filter && !matches(`${item.title} ${item.desc} ${item.slug}`, state.filter)) continue
    groups.set(item.group, [...(groups.get(item.group) ?? []), item])
  }
  const undated = groups.get("날짜 없음")
  if (undated) {
    groups.delete("날짜 없음")
    groups.set("날짜 없음", undated)
  }

  const nodes: HTMLElement[] = []
  for (const [group, docs] of groups) {
    if (group) {
      const heading = document.createElement("h2")
      heading.textContent = group
      nodes.push(heading)
    }
    const ul = document.createElement("ul")
    for (const doc of docs) {
      const a = document.createElement("a")
      a.href = joinSegments(list.dataset.root!, doc.slug)
      if (doc.slug === current) a.setAttribute("aria-current", "page")
      const title = document.createElement("span")
      title.className = "doc-title"
      title.textContent = doc.title
      a.append(title)
      if (doc.marks) {
        const marks = document.createElement("span")
        marks.className = "marks"
        marks.setAttribute("role", "img")
        const label = (Object.keys(KINDS) as Kind[])
          .map((k) => [KINDS[k][0], doc.marks!.filter((m) => m === k).length] as const)
          .filter(([, n]) => n > 0)
          .map(([name, n]) => `${name} ${n}`)
          .join(", ")
        marks.setAttribute("aria-label", `지금 결론: ${label}`)
        marks.title = label
        for (const kind of doc.marks) {
          const dot = document.createElement("i")
          dot.className = `mark ${kind}`
          marks.append(dot)
        }
        title.append(marks)
      }
      if (doc.desc) {
        const desc = document.createElement("span")
        desc.className = "doc-desc"
        desc.textContent = doc.desc
        a.append(desc)
      }
      const li = document.createElement("li")
      li.append(a)
      ul.append(li)
    }
    nodes.push(ul)
  }
  if (nodes.length === 0) {
    const empty = document.createElement("p")
    empty.textContent = "맞는 문서가 없습니다."
    nodes.push(empty)
  }
  body.replaceChildren(...nodes)
}

async function setupList() {
  const list = document.querySelector<HTMLElement>(".doc-list")
  if (!list || !WIDE.matches) return
  const { section, src } = list.dataset as { section: string; src: string }
  const body = list.querySelector<HTMLElement>(".doc-list-body")!
  const input = list.querySelector<HTMLInputElement>(".doc-list-filter")!
  if (state.section !== section) Object.assign(state, { section, scroll: 0, filter: "" })

  let items = cache.get(section)
  if (!items) {
    const response = await fetch(src).catch(() => undefined)
    if (!response?.ok) return
    items = (await response.json()) as DocItem[]
    cache.set(section, items)
    if (!list.isConnected) return
  }

  const current = getFullSlug(window)
  input.value = state.filter
  render(list, items, current)
  body.scrollTop = state.scroll

  // 링크나 검색으로 들어왔으면 지금 문서가 보이도록
  const active = body.querySelector<HTMLElement>("[aria-current]")
  if (active) {
    const [a, b] = [active.getBoundingClientRect(), body.getBoundingClientRect()]
    if (a.top < b.top || a.bottom > b.bottom) {
      body.scrollTop += a.top - b.top - (b.height - a.height) / 2
    }
  }
  state.scroll = body.scrollTop

  const onScroll = () => (state.scroll = body.scrollTop)
  const onInput = () => {
    state.filter = input.value.trim()
    render(list, items, current)
    body.scrollTop = 0
  }
  body.addEventListener("scroll", onScroll, { passive: true })
  input.addEventListener("input", onInput)
  window.addCleanup(() => {
    body.removeEventListener("scroll", onScroll)
    input.removeEventListener("input", onInput)
  })
}

// 전체 목록 페이지의 찾기
function setupCatalogFilter() {
  const input = document.querySelector<HTMLInputElement>(".doc-filter")
  if (!input) return
  const onInput = () => {
    const filter = input.value.trim()
    let shown = 0
    for (const group of document.querySelectorAll<HTMLElement>(".doc-group")) {
      let inGroup = 0
      for (const li of group.querySelectorAll<HTMLElement>(".doc-rows > li")) {
        li.hidden = !!filter && !matches(li.textContent ?? "", filter)
        if (!li.hidden) inGroup++
      }
      group.hidden = inGroup === 0
      shown += inGroup
    }
    document.querySelector<HTMLElement>(".doc-empty")!.hidden = shown > 0
  }
  input.value = ""
  input.addEventListener("input", onInput)
  window.addCleanup(() => input.removeEventListener("input", onInput))
}

document.addEventListener("nav", () => {
  void setupList()
  setupCatalogFilter()
})
WIDE.addEventListener("change", () => void setupList())

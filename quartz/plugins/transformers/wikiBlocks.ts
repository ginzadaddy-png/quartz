import { Element, ElementContent, Root, Text } from "hast"
import { toString } from "hast-util-to-string"
import { visit } from "unist-util-visit"
import { QuartzTransformerPlugin } from "../types"

// 위키 md의 관례를 화면용 클래스로 바꾼다. md 원본은 그대로 둔다.
//  1) 「지금 결론」·「지금 흐름」 블록 → section.verdict (라벨 이모지는 글자 배지로)
//  2) 💡·⚠️로 시작하는 인용 → blockquote.tip / .warn (이모지는 빼고 경고에만 선 아이콘을 단다)
const LABELS: [string, string, string][] = [
  ["📜", "rule", "공식 규칙"],
  ["📊", "observed", "관측·추정"],
  ["💭", "view", "해석"],
]

const isEl = (n: { type: string } | undefined, tag?: string): n is Element =>
  n?.type === "element" && (!tag || (n as Element).tagName === tag)

const el = (tagName: string, className: string[], children: ElementContent[]): Element => ({
  type: "element",
  tagName,
  properties: { className },
  children,
})

function firstText(node: Element): Text | undefined {
  let found: Text | undefined
  visit(node, "text", (t: Text) => {
    if (t.value.trim()) {
      found = t
      return false
    }
  })
  return found
}

const warnIcon = (): Element => ({
  type: "element",
  tagName: "svg",
  properties: { className: ["warn-icon"], viewBox: "0 0 24 24", role: "img", ariaLabel: "주의" },
  children: [
    {
      type: "element",
      tagName: "path",
      properties: { d: "M12 4 2.8 19.5h18.4zM12 10v4.5M12 17v.01" },
      children: [],
    },
  ],
})

function markCallout(quote: Element) {
  const text = firstText(quote)
  const mark = text?.value.match(/^\s*(💡|⚠)\uFE0F?\s*/u)
  if (!text || !mark) return
  const warn = mark[1] === "⚠"
  quote.properties.className = [warn ? "warn" : "tip"]
  text.value = text.value.slice(mark[0].length)
  if (warn) quote.children.unshift(warnIcon())
}

function markProposition(li: Element) {
  const text = firstText(li)
  const label = LABELS.find(([emoji]) => text?.value.trimStart().startsWith(emoji))
  if (text && label) {
    text.value = text.value.replace(label[0], "").trimStart()
    li.children.unshift(el("div", ["verdict-badge", label[1]], [{ type: "text", value: label[2] }]))
  }

  for (const list of li.children) {
    if (!isEl(list, "ul")) continue
    for (const item of list.children) {
      if (!isEl(item, "li")) continue
      const t = firstText(item)
      const key = t?.value.match(/^\s*(근거|바뀌는 조건)\s*:\s*/)
      if (!t || !key) continue
      t.value = t.value.slice(key[0].length)
      item.children.unshift(el("b", ["verdict-key"], [{ type: "text", value: key[1] }]))
    }
  }
}

function wrapVerdict(root: Root) {
  for (let i = 0; i < root.children.length; i++) {
    const heading = root.children[i]
    if (!isEl(heading, "h2") || !/^지금 (결론|흐름)/.test(toString(heading))) continue

    let end = i + 1
    while (end < root.children.length) {
      const node = root.children[end]
      if (isEl(node, "ol") || isEl(node, "h2")) break
      end++
    }
    const list = root.children[end]
    if (!isEl(list, "ol")) continue

    const inner = root.children.slice(i, end + 1) as ElementContent[]
    for (const node of inner) {
      if (!isEl(node, "blockquote")) continue
      node.properties.className = ["verdict-note"]
      visit(node, "text", (t: Text) => {
        for (const [emoji] of LABELS) t.value = t.value.replaceAll(`${emoji} `, "")
      })
    }
    for (const li of list.children) if (isEl(li, "li")) markProposition(li)
    root.children.splice(i, inner.length, el("section", ["verdict"], inner))
  }
}

export const WikiBlocks: QuartzTransformerPlugin = () => ({
  name: "WikiBlocks",
  htmlPlugins() {
    return [
      () => (tree: Root) => {
        wrapVerdict(tree)
        visit(tree, "element", (node: Element) => {
          if (node.tagName !== "blockquote" || node.properties.className) return
          markCallout(node)
        })
      },
    ]
  },
})

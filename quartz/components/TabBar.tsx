import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { NavIcon, TAB_PATHS } from "./WikiNav"
import style from "./styles/tabBar.scss"
// @ts-ignore
import script from "./scripts/tabBar.inline"

const TABS = [
  ["", "home", "홈"],
  ["concepts/all", "concepts", "개념"],
  ["reports/all", "reports", "보고서"],
  ["sources/all", "sources", "소스"],
] as const

// 모바일 하단 탭. 탭에 없는 분류(비교 분석·엔티티 등)는 홈에서 들어가므로 홈 탭을 켜 둔다
const TabBar: QuartzComponent = ({ fileData }: QuartzComponentProps) => {
  const slug = fileData.slug ?? ""
  const section = slug.split("/")[0]
  const active = TAB_PATHS.includes(`${section}/all`) ? `${section}/all` : ""
  const exact = slug === "index" ? "" : slug
  return (
    <nav class="tab-bar" aria-label="주요 메뉴">
      {TABS.map(([path, icon, label]) => (
        <a
          href={`/quartz/${path}`}
          aria-current={path !== active ? undefined : path === exact ? "page" : "true"}
        >
          <NavIcon name={icon} />
          <span>{label}</span>
        </a>
      ))}
      <button type="button" class="tab-search">
        <NavIcon name="search" />
        <span>검색</span>
      </button>
    </nav>
  )
}

TabBar.css = style
TabBar.afterDOMLoaded = script

export default (() => TabBar) satisfies QuartzComponentConstructor

import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { classNames } from "../util/lang"
import { SECTIONS } from "../util/catalog"

const ICONS: Record<string, string> = {
  home: "M3 11 12 3.5 21 11M5.5 9.5V20h13V9.5M10 20v-6h4v6",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.01",
  clock: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2",
  concepts: "M9 18h6M10 21h4M8.5 15C7 13.8 6 12 6 10a6 6 0 0 1 12 0c0 2-1 3.8-2.5 5z",
  comparisons: "M12 4v16M8 20h8M5 7h14M5 7l-3 7a3.2 3.2 0 0 0 6 0zM19 7l-3 7a3.2 3.2 0 0 0 6 0z",
  reports: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  sources: "M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2zM12 6v14",
  entities: "M4 21V5l8-2v18M12 9h8v12M2 21h20M7.5 8h1M7.5 12h1M7.5 16h1M16 13h1M16 17h1",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",
  decisions: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM8.5 12l2.5 2.5 4.5-5",
}

export const NavIcon = ({ name }: { name: string }) => (
  <svg class="wiki-nav-icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={ICONS[name]} />
  </svg>
)

// 모바일 하단 탭에 있는 경로 — 모바일 홈의 메뉴에서는 중복이라 숨긴다
export const TAB_PATHS = ["", "concepts/all", "reports/all", "sources/all"]

const WikiNav: QuartzComponent = ({ fileData, allFiles, displayClass }: QuartzComponentProps) => {
  // 분류별 파일 수 — sources/, entities/, concepts/, comparisons/, reports/, decisions/ prefix로 카운트
  const countBy = (prefix: string) =>
    allFiles.filter((f) => {
      const s = f.slug ?? ""
      // 'all' 카탈로그 페이지는 제외
      return s.startsWith(prefix + "/") && !s.endsWith("/all")
    }).length

  // 링크 helper — root-relative 절대 경로 (trailing slash 페이지에서 ../ resolve 실패 회피)
  // pathToRoot이 file URL과 folder URL의 trailing slash 차이로 한 단계 부족하게 계산되는
  // 버그가 있어 baseUrl `quartz/`에 명시적으로 의존하는 절대 경로 사용
  const baseDir = "/quartz"
  const slug = fileData.slug ?? ""

  const Item = (props: {
    path: string
    icon: string
    label: string
    count?: number
    current: boolean
  }) => (
    <li class={TAB_PATHS.includes(props.path) ? "in-tabs" : undefined}>
      <a href={`${baseDir}/${props.path}`} aria-current={props.current ? "page" : undefined}>
        <NavIcon name={props.icon} />
        <span class="wiki-nav-label">{props.label}</span>
        {props.count !== undefined && <span class="wiki-nav-count">{props.count}</span>}
      </a>
    </li>
  )

  // 챗봇 delist (2026-09-03): 사이트에서 내림 (테스트 개발, 실사용 계획 없음). 복구 시 이 const + 아래 "AI 챗봇" nav 블록 주석 해제
  // const chatUrl = "https://huggingface.co/spaces/ginzadaddy/ginza-wiki-chat"

  return (
    <nav class={classNames(displayClass, "wiki-nav")}>
      {/* 챗봇 delist (2026-09-03): 복구 시 이 블록 + 위 chatUrl const 주석 해제
      <div class="wiki-nav-section">
        <h3 class="wiki-nav-heading">AI 챗봇</h3>
        <ul>
          <li>
            <a class="wiki-nav-chat" href={chatUrl} target="_blank" rel="noopener">
              💬 위키에 질문하기 ↗
            </a>
          </li>
        </ul>
      </div>
      */}

      <div class="wiki-nav-section">
        <h3 class="wiki-nav-heading">탐색</h3>
        <ul>
          <Item path="" icon="home" label="홈" current={slug === "index"} />
          <Item path="overview" icon="info" label="위키 소개" current={slug === "overview"} />
          <Item
            path="changelog"
            icon="clock"
            label="업데이트 소식"
            current={slug === "changelog"}
          />
        </ul>
      </div>

      <div class="wiki-nav-section">
        <h3 class="wiki-nav-heading">분류</h3>
        <ul>
          {SECTIONS.map(([folder, label]) => (
            <Item
              path={`${folder}/all`}
              icon={folder}
              label={label}
              count={countBy(folder)}
              current={slug.startsWith(folder + "/")}
            />
          ))}
        </ul>
      </div>
    </nav>
  )
}

WikiNav.css = `
.wiki-nav {
  font-size: 0.9rem;
  margin-top: 0.75rem;
}

.wiki-nav-section {
  margin-bottom: 1.5rem;
}

.wiki-nav-heading {
  font-size: 0.8125rem;
  font-weight: 600;
  color: var(--gray);
  text-transform: none;
  margin: 0 0 0.5rem 0;
  padding: 0 8px;
}

.wiki-nav ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.wiki-nav li {
  margin: 0 0 2px;
  padding: 0;
}

.wiki-nav li > a {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  box-sizing: border-box;
  min-height: 36px;
  padding: 4px 8px;
  border-radius: 8px;
  font-size: 0.9375rem;
  font-weight: 400;
  color: var(--darkgray);
  text-decoration: none !important;
  background: transparent !important;
  transition: background 0.12s;
}

.wiki-nav li > a:hover {
  background: var(--fill) !important;
  text-decoration: none !important;
}

.wiki-nav li > a[aria-current="page"] {
  background: var(--active) !important;
  font-weight: 600;
}

.wiki-nav li > a[aria-current="page"] .wiki-nav-count {
  color: var(--darkgray);
}

.wiki-nav-icon {
  width: 18px;
  height: 18px;
  flex: none;
  fill: none;
  stroke: var(--gray);
  stroke-width: 1.5;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.wiki-nav li > a[aria-current="page"] .wiki-nav-icon {
  stroke: var(--darkgray);
}

.wiki-nav-chat {
  font-weight: 600 !important;
  background: rgba(31, 75, 168, 0.07) !important;
}

.wiki-nav-chat:hover {
  background: rgba(31, 75, 168, 0.14) !important;
}

[saved-theme="dark"] .wiki-nav-chat {
  background: rgba(136, 179, 232, 0.10) !important;
}

.wiki-nav-label {
  flex: 1;
}

.wiki-nav-count {
  font-size: 0.8125rem;
  font-weight: 400;
  color: var(--gray);
  font-variant-numeric: tabular-nums;
}
`

export default (() => WikiNav) satisfies QuartzComponentConstructor

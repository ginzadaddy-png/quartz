import { QuartzComponent, QuartzComponentConstructor, QuartzComponentProps } from "./types"
import { getCatalog, isDocPage, sectionOf } from "../util/catalog"
import { joinSegments, pathToRoot } from "../util/path"
import style from "./styles/docList.scss"
// @ts-ignore
import script from "./scripts/docList.inline"

// 넓은 화면에서 본문 옆에 놓이는 문서 목록. 내용은 docList.inline.ts가 채운다
const DocList: QuartzComponent = ({ fileData, allFiles }: QuartzComponentProps) => {
  const slug = fileData.slug!
  if (!isDocPage(slug)) return null
  const [section, label] = sectionOf(slug)!
  const root = pathToRoot(slug)
  return (
    <nav
      class="doc-list"
      aria-label={`${label} 목록`}
      data-section={section}
      data-root={root}
      data-src={joinSegments(root, `static/doclist/${section}.json`)}
    >
      <div class="doc-list-head">
        <strong>{label}</strong>
        <span>{getCatalog(allFiles).get(section)!.length}개</span>
        <input
          type="search"
          class="doc-list-filter"
          placeholder={`${label}에서 찾기`}
          aria-label={`${label}에서 찾기`}
        />
      </div>
      <div class="doc-list-body"></div>
    </nav>
  )
}

DocList.css = style
DocList.afterDOMLoaded = script

export default (() => DocList) satisfies QuartzComponentConstructor

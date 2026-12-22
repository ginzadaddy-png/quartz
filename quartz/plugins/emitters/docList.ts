import { QuartzEmitterPlugin } from "../types"
import { FullSlug } from "../../util/path"
import { getCatalog } from "../../util/catalog"
import { write } from "./helpers"

// 목록 단이 읽는 분류별 목록. 페이지마다 목록을 넣으면 사이트가 수십 MB 커져서 따로 둔다
export const DocListIndex: QuartzEmitterPlugin = () => {
  const emit: ReturnType<QuartzEmitterPlugin>["emit"] = async function* (ctx, content) {
    const catalog = getCatalog(content.map(([, file]) => file.data))
    for (const [section, items] of catalog) {
      yield write({
        ctx,
        slug: `static/doclist/${section}` as FullSlug,
        ext: ".json",
        content: JSON.stringify(items),
      })
    }
  }
  return { name: "DocListIndex", emit, partialEmit: emit }
}

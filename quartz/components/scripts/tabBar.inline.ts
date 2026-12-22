// 검색 탭은 상단 검색 버튼과 같은 검색창을 연다
document.addEventListener("nav", () => {
  const tab = document.querySelector<HTMLButtonElement>(".tab-search")
  const search = document.querySelector<HTMLButtonElement>(".search > .search-button")
  if (!tab || !search) return
  const open = () => search.click()
  tab.addEventListener("click", open)
  window.addCleanup(() => tab.removeEventListener("click", open))
})

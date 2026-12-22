import { QuartzConfig } from "./quartz/cfg"
import * as Plugin from "./quartz/plugins"

/**
 * Quartz 4 Configuration
 *
 * See https://ginzadaddy-png.github.io/quartz/configuration for more information.
 */
const config: QuartzConfig = {
  configuration: {
    pageTitle: "Game Dev Wiki",
    pageTitleSuffix: "",
    enableSPA: true,
    enablePopovers: true,
    analytics: {
      provider: "plausible",
    },
    locale: "ko-KR",
    baseUrl: "ginzadaddy-png.github.io/quartz",
    ignorePatterns: ["private", "templates", ".obsidian", "**/*.html"],
    defaultDateType: "modified",
    theme: {
      fontOrigin: "googleFonts",
      cdnCaching: true,
      typography: {
        header: "Noto Sans KR", // OG 이미지 생성용. 화면 글꼴은 custom.scss의 Pretendard
        body: "Noto Sans KR",
        code: "IBM Plex Mono",
      },
      colors: {
        lightMode: {
          light: "#ffffff",
          lightgray: "#e5e5ea",
          gray: "#5b5b62",
          darkgray: "#1a1a1c",
          dark: "#1a1a1c",
          secondary: "#0059bd",
          tertiary: "#0060cc",
          highlight: "#e4eefa",
          textHighlight: "#fff23688",
        },
        darkMode: {
          light: "#1c1c1e",
          lightgray: "#3a3a3e",
          gray: "#aeaeb6",
          darkgray: "#e8e8ec",
          dark: "#f2f2f4",
          secondary: "#6bb3ff",
          tertiary: "#8cc4ff",
          highlight: "#1b2f47",
          textHighlight: "#b3aa0288",
        },
      },
    },
  },
  plugins: {
    transformers: [
      Plugin.FrontMatter(),
      Plugin.CreatedModifiedDate({
        priority: ["frontmatter", "git", "filesystem"],
      }),
      Plugin.SyntaxHighlighting({
        theme: {
          light: "github-light",
          dark: "github-dark",
        },
        keepBackground: false,
      }),
      Plugin.ObsidianFlavoredMarkdown({ enableInHtmlEmbed: false }),
      Plugin.GitHubFlavoredMarkdown(),
      Plugin.TableOfContents(),
      Plugin.CrawlLinks({ markdownLinkResolution: "shortest" }),
      Plugin.Description(),
      Plugin.Latex({ renderEngine: "katex" }),
      Plugin.WikiBlocks(),
    ],
    filters: [Plugin.RemoveDrafts()],
    emitters: [
      Plugin.AliasRedirects(),
      Plugin.ComponentResources(),
      Plugin.ContentPage(),
      Plugin.FolderPage(),
      Plugin.TagPage(),
      Plugin.ContentIndex({
        enableSiteMap: true,
        enableRSS: true,
      }),
      Plugin.Assets(),
      Plugin.Static(),
      Plugin.DocListIndex(),
      Plugin.Favicon(),
      Plugin.NotFoundPage(),
      // Comment out CustomOgImages to speed up build time
      Plugin.CustomOgImages(),
    ],
  },
}

export default config

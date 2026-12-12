import type { SiteConfig } from "@/types/siteConfig";

export const siteConfig = {
  // 可用： zh-CN, en-US
  lang: "zh-CN",

  title: "Mistveil",

  subTitle: "在雾与幕之间，写下清晰。",

  description: ["穿过雾幕，成为更清晰的自己。", "在雾与幕之间，记录思想、故事与微光。"],

  // 站点 URL（决定 sitemap 和链接的生成；部署前请替换为你的站点地址）
  siteUrl: "https://yeyuchuan.qzz.io",

  // OpenGraph/Twitter 社交元数据总开关，仅生产构建时生效，开启后会在构建时生成分享链接解析后的图片，推荐开启
  generateOpenGraph: false,

  owner: "叶羽川",

  gravatarUrl: "http://q.qlogo.cn/headimg_dl?dst_uin=2155415951&spec=640&img_type=jpg",

  // Favicon 配置，文件位置处于 ./public/ 中
  // rel 支持：icon、shortcut icon、apple-touch-icon、manifest
  // sizes 和 type 可以省略；未填写的项目不会生成对应 HTML，空 src 会被忽略
  favicon: [
    {
      src: "/favicon.ico",
      rel: "icon",
      type: "image/x-icon",
    },
    {
      src: "/favicon-16x16.png",
      sizes: "16x16",
      rel: "icon",
      type: "image/png",
    },
    {
      src: "/favicon-32x32.png",
      sizes: "32x32",
      rel: "icon",
      type: "image/png",
    },
    {
      src: "/favicon-48x48.png",
      sizes: "48x48",
      rel: "icon",
      type: "image/png",
    },
    {
      src: "/favicon-96x96.png",
      sizes: "96x96",
      rel: "icon",
      type: "image/png",
    },
    {
      src: "/apple-touch-icon.png",
      sizes: "180x180",
      rel: "apple-touch-icon",
      type: "image/png",
    },
    {
      src: "/web-app-manifest-192x192.png",
      sizes: "192x192",
      rel: "icon",
      type: "image/png",
    },
    {
      src: "/web-app-manifest-512x512.png",
      sizes: "512x512",
      rel: "icon",
      type: "image/png",
    },
  ],

  // 首页主视觉图片；任意一项不填时，两种主题共用另一张图片
  // 图片位置处于 ./src/assets/ 中
  heroImageLight: "images/hero_light.png",
  heroImageDark: "images/hero_dark.png",
} as const satisfies SiteConfig;

import type { Metadata } from "next";
import { pageMetadata } from "@/lib/metadata";

/**
 * 必须显式给 alternates：App Router 的 metadata 逐字段继承，root layout 写了
 * canonical:"/"，不写就会被传染成首页副本。pageMetadata 是站内唯一入口。
 * 测试期不进 sitemap，也不给索引 —— 这是叠加原型，不是正式栏目。
 */
export const metadata: Metadata = {
  ...pageMetadata({
    path: "/plate",
    title: "PLATE 0 · 图版零号 | DIAGONAL",
    description:
      "对角线计划归档记录的四种投影：坐标板、台账、图版、夜航观测窗。同一份 266 条记录，按真实经纬度与发布时间落点。",
  }),
  robots: { index: false, follow: true },
};

export default function PlateLayout({ children }: { children: React.ReactNode }) {
  return children;
}

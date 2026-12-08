import type { AdmonitionType } from "@/types";
import type { Blockquote, Paragraph, Root } from "mdast";
import type { Plugin } from "unified";
import { visit } from "unist-util-visit";

declare module "mdast" {
	interface Data {
		hName?: string | undefined;
		hProperties?: Record<string, string | string[]> | undefined;
	}
}

const ALERT_MARKER_RE = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\](?:[ \t]+([^\n]+))?(?:\n|$)/i;

// biome-ignore lint/suspicious/noExplicitAny: 节点经 hName/hProperties 直接映射为 HTML，children 混合块级与行内节点
function h(tagName: string, properties: Record<string, string | string[]>, children: any[]): Paragraph {
	return {
		children,
		data: { hName: tagName, hProperties: properties },
		type: "paragraph",
	};
}

/**
 * 将 GitHub 风格的告警引用块（> [!NOTE]、> [!TIP]、> [!IMPORTANT]、> [!WARNING]、> [!CAUTION]）
 * 转换为带 .aside 样式的 <aside> 元素，保持 Markdown 源码在 GitHub 和编辑器中原生可读。
 */
export const remarkAdmonitions: Plugin<[], Root> = () => (tree) => {
	visit(tree, "blockquote", (node: Blockquote, index, parent) => {
		if (!parent || index === undefined) return;
		const firstParagraph = node.children[0];
		if (firstParagraph?.type !== "paragraph") return;
		const firstChild = firstParagraph.children[0];
		if (firstChild?.type !== "text") return;

		const match = firstChild.value.match(ALERT_MARKER_RE);
		const rawType = match?.[1];
		if (!match || !rawType) return;

		const admonitionType = rawType.toLowerCase() as AdmonitionType;
		const title = match[2]?.trim() || admonitionType;
		const rest = firstChild.value.slice(match[0].length);

		if (rest.length > 0) {
			firstChild.value = rest;
		} else {
			firstParagraph.children.shift();
			if (firstParagraph.children[0]?.type === "break") {
				firstParagraph.children.shift();
			}
		}

		if (firstParagraph.children.length === 0) {
			node.children.shift();
		}

		// Do not change prefix to AD, ADM, or similar, adblocks will block the content inside.
		const aside = h(
			"aside",
			{ "aria-label": title, className: ["aside", `aside-${admonitionType}`] },
			[
				h("p", { "aria-hidden": "true", className: ["aside-title"] }, [
					{ type: "text", value: title },
				]),
				h("div", { className: ["aside-content"] }, node.children),
			],
		);

		parent.children[index] = aside;
	});
};

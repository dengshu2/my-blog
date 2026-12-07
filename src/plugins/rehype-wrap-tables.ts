import type { Element, Root } from "hast";
import { SKIP, visit } from "unist-util-visit";

// 为 Markdown 渲染出的 <table> 外层包裹横向滚动容器，
// 避免多列宽表在手机端被强行挤压断字或撑破页面布局
export function rehypeWrapTables() {
	return (tree: Root) => {
		visit(tree, "element", (node: Element, index, parent) => {
			if (node.tagName !== "table" || !parent || index === undefined) return;
			if (
				parent.type === "element" &&
				parent.tagName === "div" &&
				Array.isArray(parent.properties?.className) &&
				parent.properties.className.includes("table-wrapper")
			) {
				return;
			}

			const wrapper: Element = {
				children: [node],
				properties: { className: ["table-wrapper"] },
				tagName: "div",
				type: "element",
			};

			parent.children[index] = wrapper;
			return [SKIP, index + 1];
		});
	};
}

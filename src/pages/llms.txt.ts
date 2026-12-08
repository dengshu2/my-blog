import { getAllPosts, getPostSortDate, sortMDByDate } from "@/data/post";
import { siteConfig } from "@/site-config";
import type { APIRoute } from "astro";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	timeZone: siteConfig.date.options.timeZone,
});

export const GET: APIRoute = async ({ site }) => {
	const origin = (site ?? new URL("https://blog.runningotter.com/")).href;
	const posts = sortMDByDate(await getAllPosts());

	const lines: string[] = [
		`# ${siteConfig.title}`,
		"",
		`> ${siteConfig.description}（作者：${siteConfig.author}）`,
		"",
		"## Pages",
		"",
		`- [首页](${new URL("/", origin).href})`,
		`- [关于](${new URL("/about/", origin).href})`,
		`- [归档](${new URL("/posts/", origin).href})`,
		`- [书影音](${new URL("/shelf/", origin).href})`,
		`- [游戏](${new URL("/games/", origin).href})`,
		`- [RSS](${new URL("/rss.xml", origin).href})`,
		"",
		"## Posts",
		"",
		...posts.map((post) => {
			const mdUrl = new URL(`/posts/${post.id}.md`, origin).href;
			const date = dateFormatter.format(getPostSortDate(post));
			const desc = post.data.description.replace(/\s+/g, " ").trim();
			return `- [${post.data.title}](${mdUrl}): ${desc} (${date})`;
		}),
		"",
	];

	return new Response(lines.join("\n"), {
		headers: {
			"Content-Type": "text/plain; charset=utf-8",
		},
	});
};

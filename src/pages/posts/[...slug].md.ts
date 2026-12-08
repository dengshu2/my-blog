import type { CollectionEntry } from "astro:content";
import { getAllPosts } from "@/data/post";
import { siteConfig } from "@/site-config";
import type { APIRoute, GetStaticPaths } from "astro";

const dateFormatter = new Intl.DateTimeFormat("en-CA", {
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	timeZone: siteConfig.date.options.timeZone,
});

export const getStaticPaths = (async () => {
	const posts = await getAllPosts();
	return posts.map((post) => ({
		params: { slug: post.id },
		props: { post },
	}));
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props, site }) => {
	const { post } = props as { post: CollectionEntry<"post"> };
	const origin = (site ?? new URL("https://blog.runningotter.com/")).href;
	const htmlUrl = new URL(`/posts/${post.id}/`, origin).href;

	const metaLines = [
		`- URL: ${htmlUrl}`,
		`- Author: ${siteConfig.author}`,
		`- Published: ${dateFormatter.format(post.data.publishDate)}`,
		post.data.updatedDate ? `- Updated: ${dateFormatter.format(post.data.updatedDate)}` : null,
		post.data.tags.length > 0 ? `- Tags: ${post.data.tags.join(", ")}` : null,
	].filter(Boolean);

	const markdown = [
		`# ${post.data.title}`,
		"",
		`> ${post.data.description}`,
		"",
		...metaLines,
		"",
		"---",
		"",
		(post.body ?? "").trim(),
		"",
	].join("\n");

	return new Response(markdown, {
		headers: {
			"Content-Type": "text/markdown; charset=utf-8",
		},
	});
};

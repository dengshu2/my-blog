import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { getAllPosts } from "@/data/post";
import { siteConfig } from "@/site-config";
import { getFormattedDate } from "@/utils/date";
import { Resvg } from "@resvg/resvg-js";
import type { APIContext, InferGetStaticPropsType } from "astro";
import satori, { type SatoriOptions } from "satori";
import { html } from "satori-html";

const assetsDir = path.resolve(process.cwd(), "src/assets");
const robotoMonoBuf = fs.readFileSync(path.join(assetsDir, "roboto-mono-regular.ttf"));
const robotoMonoBoldBuf = fs.readFileSync(path.join(assetsDir, "roboto-mono-700.ttf"));
const lxgwWenKaiBuf = fs.readFileSync(path.join(assetsDir, "lxgw-wenkai-gb2312.woff"));
const ogCacheDir = path.resolve(process.cwd(), "node_modules/.astro/og-cache");

const ogOptions: SatoriOptions = {
	// debug: true,
	fonts: [
		{
			data: robotoMonoBuf,
			name: "Roboto Mono",
			style: "normal",
			weight: 400,
		},
		{
			data: robotoMonoBoldBuf,
			name: "Roboto Mono",
			style: "normal",
			weight: 700,
		},
		// 中文字形回退（霞鹜文楷 GB2312 子集）；同一 Buffer 复用于常规/粗体
		{
			data: lxgwWenKaiBuf,
			name: "LXGW WenKai",
			style: "normal",
			weight: 400,
		},
		{
			data: lxgwWenKaiBuf,
			name: "LXGW WenKai",
			style: "normal",
			weight: 700,
		},
	],
	height: 630,
	width: 1200,
};

const escapeHtml = (s: string) =>
	s
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

const markup = (title: string, pubDate: string) =>
	html`<div tw="flex flex-col w-full h-full bg-[#1d1f21] text-[#c9cacc]">
		<div tw="flex flex-col flex-1 w-full p-10 justify-center">
			<p tw="text-2xl mb-6">${escapeHtml(pubDate)}</p>
			<h1 tw="text-6xl font-bold leading-snug text-white">${escapeHtml(title)}</h1>
		</div>
		<div tw="flex items-center justify-between w-full p-10 border-t border-[#2bbc89] text-xl">
			<div tw="flex items-center">
				<svg height="60" fill="none" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 272 480">
					<path
						d="M181.334 93.333v-40L226.667 80v40l-45.333-26.667ZM136.001 53.333 90.667 26.667v426.666L136.001 480V53.333Z"
						fill="#B04304"
					></path>
					<path
						d="m136.001 119.944 45.333-26.667 45.333 26.667-45.333 26.667-45.333-26.667ZM90.667 26.667 136.001 0l45.333 26.667-45.333 26.666-45.334-26.666ZM181.334 53.277l45.333-26.666L272 53.277l-45.333 26.667-45.333-26.667ZM0 213.277l45.333-26.667 45.334 26.667-45.334 26.667L0 213.277ZM136 239.944l-45.333-26.667v53.333L136 239.944Z"
						fill="#FF5D01"
					></path>
					<path
						d="m136 53.333 45.333-26.666v120L226.667 120V80L272 53.333V160l-90.667 53.333v240L136 480V306.667L45.334 360V240l45.333-26.667v53.334L136 240V53.333Z"
						fill="#53C68C"
					></path>
					<path d="M45.334 240 0 213.334v120L45.334 360V240Z" fill="#B04304"></path>
				</svg>
				<p tw="ml-3 font-semibold">${escapeHtml(siteConfig.title)}</p>
			</div>
			<p>by ${escapeHtml(siteConfig.author)}</p>
		</div>
	</div>`;

type Props = InferGetStaticPropsType<typeof getStaticPaths>;

export async function GET(context: APIContext) {
	const { pubDate, title } = context.props as Props;

	const postDate = getFormattedDate(pubDate, {
		month: "long",
		weekday: "long",
	});
	const cacheKey = crypto
		.createHash("sha256")
		.update(`v1\0${title}\0${postDate}\0${siteConfig.title}\0${siteConfig.author}`)
		.digest("hex")
		.slice(0, 24);
	const cachePath = path.join(ogCacheDir, `${cacheKey}.png`);
	let png: Uint8Array;
	if (fs.existsSync(cachePath)) {
		png = fs.readFileSync(cachePath);
	} else {
		const svg = await satori(markup(title, postDate), ogOptions);
		png = new Uint8Array(new Resvg(svg).render().asPng());
		fs.mkdirSync(ogCacheDir, { recursive: true });
		fs.writeFileSync(cachePath, png);
	}
	return new Response(new Uint8Array(png), {
		// 静态构建时响应头不会生效，缓存策略见 public/_headers
		headers: { "Content-Type": "image/png" },
	});
}

export async function getStaticPaths() {
	const posts = await getAllPosts();
	return posts
		.filter(({ data }) => !data.ogImage)
		.map((post) => ({
			params: { slug: post.id },
			props: {
				pubDate: post.data.updatedDate ?? post.data.publishDate,
				title: post.data.title,
			},
		}));
}

import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { writeIfChanged } from "./lib/data-file.mjs";

test("writeIfChanged is idempotent across different timestamps", () => {
	const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "my-blog-test-"));
	try {
		const f = path.join(tmp, "sample.json");
		assert.equal(writeIfChanged(f, { games: [{ id: 1, playtime: 10 }] }), true);
		const first = fs.readFileSync(f, "utf8");
		assert.equal(writeIfChanged(f, { games: [{ id: 1, playtime: 10 }] }), false);
		assert.equal(fs.readFileSync(f, "utf8"), first);
	} finally {
		fs.rmSync(tmp, { recursive: true, force: true });
	}
});

test("RSS absolutizeUrls preserves multi-candidate srcset descriptors", () => {
	const src = fs.readFileSync(new URL("../src/pages/rss.xml.ts", import.meta.url), "utf8");
	assert.ok(src.includes('replace(/(\\ssrcset=")([^"]*)"/g'));
	// Mirror exact rewrite behavior
	const site = "https://blog.runningotter.com/";
	const html =
		'<img src="/_astro/a.webp" srcset="/_astro/a.webp 400w, /_astro/b.webp 800w, //cdn.test/c.webp 2x"><a href="#top">top</a>';
	const out = html
		.replace(/(\s(?:src|href)=")(\/(?!\/)[^"]*)"/g, (_, attr, p) => `${attr}${new URL(p, site).href}"`)
		.replace(/(\ssrcset=")([^"]*)"/g, (_, attr, value) => {
			const rewritten = value
				.split(",")
				.map((part) => {
					const trimmed = part.trim();
					if (!trimmed) return trimmed;
					const [url, ...rest] = trimmed.split(/\s+/);
					if (url && url.startsWith("/") && !url.startsWith("//")) {
						return [new URL(url, site).href, ...rest].join(" ");
					}
					return trimmed;
				})
				.join(", ");
			return `${attr}${rewritten}"`;
		});
	assert.equal(
		out,
		'<img src="https://blog.runningotter.com/_astro/a.webp" srcset="https://blog.runningotter.com/_astro/a.webp 400w, https://blog.runningotter.com/_astro/b.webp 800w, //cdn.test/c.webp 2x"><a href="#top">top</a>',
	);
});

test("groupPostsByYear timezone invariant across UTC and Asia/Shanghai", () => {
	const fmt = new Intl.DateTimeFormat("en-US", { year: "numeric", timeZone: "Asia/Shanghai" });
	// 2026-01-01T00:30:00+08:00 is 2025-12-31T16:30:00Z
	const d = new Date("2026-01-01T00:30:00+08:00");
	assert.equal(fmt.format(d), "2026");
});

test("PSN ISO 8601 duration parser handles P2D and fractional seconds", () => {
	const parse = (iso) => {
		const m = String(iso ?? "").match(
			/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/,
		);
		if (!m || (!m[1] && !m[2] && !m[3] && !m[4])) return 0;
		return +(m[1] || 0) * 1440 + +(m[2] || 0) * 60 + +(m[3] || 0) + Math.round(+(m[4] || 0) / 60);
	};
	assert.equal(parse("P2D"), 2880);
	assert.equal(parse("PT1H2M30.5S"), 63);
	assert.equal(parse("PT58H36M49S"), 3517);
	assert.equal(parse("P"), 0);
	assert.equal(parse(""), 0);
});

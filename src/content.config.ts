import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

const post = defineCollection({
	loader: glob({ base: "./src/content/post", pattern: "**/*.md" }),
	schema: ({ image }) =>
		z.object({
			coverImage: z
				.object({
					alt: z.string(),
					src: image(),
				})
				.optional(),
			description: z.string().min(50).max(160),
			draft: z.boolean().default(false),
			ogImage: z.string().optional(),
			publishDate: z
				.string()
				.or(z.date())
				.transform((val) => new Date(val))
				.refine((d) => !Number.isNaN(d.getTime()), { message: "Invalid publishDate" }),
			title: z.string().max(60),
			updatedDate: z
				.string()
				.or(z.date())
				.optional()
				.transform((val) => (val ? new Date(val) : undefined))
				.refine((d) => d === undefined || !Number.isNaN(d.getTime()), {
					message: "Invalid updatedDate",
				}),
		}),
});

export const collections = { post };

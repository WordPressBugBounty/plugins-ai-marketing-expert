/**
 * ContentProPromo — Informational Pro Add-on Overview & Inline Note for Content Generator.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

const COPY = {
	'brand-voices': {
		title: __( 'Custom Brand Voices', 'ai-marketing-expert' ),
		desc: __(
			'Define reusable brand voice profiles (tone, vocabulary, style rules, audience persona) or auto-extract your brand voice with AI so every article sounds unmistakably like your brand.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Unlimited custom brand voice profiles for blogs, clients & niches', 'ai-marketing-expert' ),
			__( 'AI Brand Voice generator from sample copy or guidelines', 'ai-marketing-expert' ),
			__( 'Automatic voice injection across every generated article & workflow', 'ai-marketing-expert' ),
		],
	},
	presets: {
		title: __( 'Reusable Content Presets', 'ai-marketing-expert' ),
		desc: __(
			'Save your favorite article blueprints — target word count, tone, language, structure, FAQ, and SEO settings — and launch new articles in one click.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'One-click preset templates for listicles, tutorials, reviews & guides', 'ai-marketing-expert' ),
			__( 'Pre-configured tone, length, language, and SEO preferences', 'ai-marketing-expert' ),
			__( 'Faster content production across multiple writers and client sites', 'ai-marketing-expert' ),
		],
	},
	'bulk-queue': {
		title: __( 'Bulk Article Generator Queue', 'ai-marketing-expert' ),
		desc: __(
			'Queue up to 20 article topics at once (with optional target keywords, TOC, GEO Quick Answer Box & FAQ) and generate SEO-scored drafts automatically.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Paste up to 20 topics per batch with optional Topic | keyword1, keyword2 format', 'ai-marketing-expert' ),
			__( 'Background WP-Cron worker plus one-click live batch processor', 'ai-marketing-expert' ),
			__( 'Automatic SEO scoring and instant draft links ready to review & publish', 'ai-marketing-expert' ),
		],
	},
	humanize: {
		title: __( 'Deep Humanize & Version History', 'ai-marketing-expert' ),
		desc: __(
			'Polish AI drafts with structure-preserving Deep Humanize and compare saved revision snapshots in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'internal-links': {
		title: __( 'Auto Internal Linking & Multi-Plugin SEO Sync', 'ai-marketing-expert' ),
		desc: __(
			'Automatically inject contextual internal links on publish and sync meta titles/descriptions to Yoast, Rank Math, and AIOSEO in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'woo-writer': {
		title: __( 'WooCommerce Bulk Product AI Writer', 'ai-marketing-expert' ),
		desc: __(
			'Filter products missing descriptions or SEO metadata, generate high-converting long descriptions, short hooks, and SEO meta in bulk, and auto-sync to Yoast, Rank Math & AIOSEO.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Filter products missing descriptions, short descriptions, or SEO meta', 'ai-marketing-expert' ),
			__( 'One-click Preview & Edit or Bulk Generate & Save across dozens of products', 'ai-marketing-expert' ),
			__( 'Uses real WooCommerce price, SKU, categories & attributes for accurate copy', 'ai-marketing-expert' ),
			__( 'Auto-syncs SEO meta title, description & focus keyword to Yoast / Rank Math / AIOSEO', 'ai-marketing-expert' ),
		],
	},
};

const ContentProPromo = ( { feature = 'brand-voices', inline = false } ) => {
	const info = COPY[ feature ] || COPY[ 'brand-voices' ];

	return (
		<ProPromoCard
			title={ info.title }
			description={ info.desc }
			bullets={ info.bullets || [] }
			medium={ `content_${ feature }` }
			campaign="content_pro"
			accent="#4338CA"
			inline={ inline }
		/>
	);
};

export default ContentProPromo;

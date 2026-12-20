/**
 * SeoProPromo — Informational Pro Add-on Overview & Inline Notes for SEO Analyzer extensions.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

const COPY = {
	'topic-map': {
		title: __( 'Topical Authority Map (Pillar & Cluster)', 'ai-marketing-expert' ),
		desc: __(
			'Build AI-powered pillar and cluster content architectures, track topical coverage across your site, and launch new cluster articles in one click.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Visual pillar-and-cluster topical authority mapping', 'ai-marketing-expert' ),
			__( 'Coverage gap analysis with one-click article creation', 'ai-marketing-expert' ),
			__( 'Keyword cluster grouping and internal link planning', 'ai-marketing-expert' ),
		],
	},
	'content-calendar': {
		title: __( 'AI SEO Content Calendar', 'ai-marketing-expert' ),
		desc: __(
			'Plan, prioritize, and schedule keyword-targeted content campaigns with an AI-assisted editorial calendar synced directly to your Content Generator.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'AI-generated monthly SEO content schedules around your target keywords', 'ai-marketing-expert' ),
			__( 'Status tracking from idea to draft and published', 'ai-marketing-expert' ),
			__( 'One-click launch into AI Content Generator with pre-filled brief', 'ai-marketing-expert' ),
		],
	},
	'link-building': {
		title: __( 'Link Building & Outreach Pipeline', 'ai-marketing-expert' ),
		desc: __(
			'Manage backlink prospects, generate personalized outreach pitches with AI, and track link status from prospect to live placement in one CRM-style pipeline.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'AI-powered link prospect suggestions and outreach email drafts', 'ai-marketing-expert' ),
			__( 'Pipeline stages from prospect to contacted and live backlink', 'ai-marketing-expert' ),
			__( 'Target URL, anchor text, and outreach note tracking', 'ai-marketing-expert' ),
		],
	},
	'rank-tracker': {
		title: __( 'Keyword Rank & Visibility Monitor', 'ai-marketing-expert' ),
		desc: __(
			'Track target keywords, log ranking history over time, and visualize position movements with trend charts and scheduled checks in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Centralized target keyword tracking with position history', 'ai-marketing-expert' ),
			__( 'Visual ranking trend charts and movement summaries', 'ai-marketing-expert' ),
			__( 'Scheduled WP-Cron checks and on-demand keyword updates', 'ai-marketing-expert' ),
		],
	},
	automation: {
		title: __( 'SEO Automation & Site-Wide Batch Audits', 'ai-marketing-expert' ),
		desc: __(
			'Run automated site-wide SEO audits, auto-generate missing meta titles and descriptions, and audit new or updated posts automatically on save.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Site-wide batch on-page SEO audits across posts, pages, and products', 'ai-marketing-expert' ),
			__( 'Scheduled SEO automation jobs and health monitoring', 'ai-marketing-expert' ),
			__( 'Automatic post-save SEO audit triggers and Entity SEO checks', 'ai-marketing-expert' ),
		],
	},
	'auto-rank': {
		title: __( 'Automated SEO Audits & Rank Monitoring', 'ai-marketing-expert' ),
		desc: __(
			'Enable automatic post-save SEO audits, bulk meta generation, and scheduled keyword rank checks in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const SeoProPromo = ( { feature = 'rank-tracker', inline = false } ) => {
	const info = COPY[ feature ] || COPY[ 'rank-tracker' ];

	return (
		<ProPromoCard
			title={ info.title }
			description={ info.desc }
			bullets={ info.bullets || [] }
			medium={ `seo_${ feature }` }
			campaign="seo_pro"
			accent="#B45309"
			inline={ inline }
		/>
	);
};

export default SeoProPromo;

/**
 * EmailProPromo — Informational Pro Add-on Overview & Inline Notes.
 *
 * Purely informational; contains zero locked code, disabled controls, or license checks.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

const COPY = {
	'lead-finder': {
		title: __( 'B2B Lead Finder & Autopilot Pipeline', 'ai-marketing-expert' ),
		desc: __(
			'Discover B2B company prospects by role, industry, location, and company size with DNS MX domain checks, CRM deduplication, and automated daily lead collection.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Instant AI B2B prospect discovery by job title, industry & location', 'ai-marketing-expert' ),
			__( '1-click import into segmented subscriber lists & tags', 'ai-marketing-expert' ),
			__( 'Autopilot pipeline that finds & queues fresh leads daily', 'ai-marketing-expert' ),
			__( 'DNS MX domain checks before adding contacts to your CRM', 'ai-marketing-expert' ),
		],
	},
	automations: {
		title: __( 'Visual Email Automations & Drip Funnels', 'ai-marketing-expert' ),
		desc: __(
			'Build multi-step automated email sequences triggered by new subscribers, tags, list joins, email opens/clicks, or WooCommerce orders — complete with step-by-step funnel analytics.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Visual drag-and-drop drip funnel & sequence builder', 'ai-marketing-expert' ),
			__( 'Event triggers for signups, tags, clicks, and WooCommerce orders', 'ai-marketing-expert' ),
			__( 'Timed delays, conditional splits & automated follow-ups', 'ai-marketing-expert' ),
			__( 'Per-step conversion & drop-off analytics dashboard', 'ai-marketing-expert' ),
		],
	},
	deliverability: {
		title: __( 'Deliverability, IMAP Bounce & Cloud ESP Sync', 'ai-marketing-expert' ),
		desc: __(
			'Protect your sender reputation automatically with Zero-Config IMAP Bounce Detection, Cloud ESP suppression sync (Brevo, SendGrid, Mailgun), and Custom Branded Tracking Domains (CNAME).',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Pure-PHP Zero-Config IMAP bounce mailbox scanner (PHP 8.0–8.4+)', 'ai-marketing-expert' ),
			__( 'Autonomous bounce & complaint sync for Brevo, SendGrid & Mailgun', 'ai-marketing-expert' ),
			__( 'Custom Branded Tracking Domain (CNAME) for open & click links', 'ai-marketing-expert' ),
			__( 'Real-time Deliverability Health & quarantined bounce monitoring', 'ai-marketing-expert' ),
		],
	},
	export: {
		title: __( 'Bulk Contact Export', 'ai-marketing-expert' ),
		desc: __(
			'Export all contacts or filtered lists and tags as clean CSV files with the separate AI Marketing Expert Pro add-on.',
			'ai-marketing-expert'
		),
		bullets: [],
	},
	'ab-testing': {
		title: __( 'A/B Subject Line Testing', 'ai-marketing-expert' ),
		desc: __(
			'Test subject line variants with AI winner analysis in the separate AI Marketing Expert Pro add-on.',
			'ai-marketing-expert'
		),
	},
	'audience-pro': {
		title: __( 'Smart Segments & Audience Range', 'ai-marketing-expert' ),
		desc: __(
			'Target Top Openers, Top Clickers, and Most Engaged contacts, or slice sends by custom Audience Range in the separate AI Marketing Expert Pro add-on.',
			'ai-marketing-expert'
		),
	},
	validation: {
		title: __( 'Advanced Email Validation', 'ai-marketing-expert' ),
		desc: __(
			'Disposable domain blocking, role-based filtering (info@, admin@), spam-pattern detection, and live DNS MX checks are available in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'tracking-domain': {
		title: __( 'Custom Branded Tracking Domain (CNAME)', 'ai-marketing-expert' ),
		desc: __(
			'Mask open and click tracking URLs with your own branded domain (e.g. track.yourdomain.com) in the separate AI Marketing Expert Pro add-on.',
			'ai-marketing-expert'
		),
	},
};

const EmailProPromo = ( { feature = 'lead-finder', compact = false, inline = false } ) => {
	const info = COPY[ feature ] || COPY[ 'lead-finder' ];

	return (
		<ProPromoCard
			title={ info.title }
			description={ info.desc }
			bullets={ info.bullets || [] }
			medium={ `email_${ feature }` }
			campaign="email_pro"
			accent="#BE123C"
			inline={ inline }
			compact={ compact }
		/>
	);
};

export default EmailProPromo;

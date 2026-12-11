/**
 * EmailProPromo — Informational Pro Add-on Overview & Inline Notes.
 *
 * Purely informational; contains zero locked code, disabled controls, or license checks.
 */

import { __ } from '@wordpress/i18n';
import Card from '../../common/Card';

const PRO_URL = 'https://wpthemespace.com/ai-marketing-expert/';

const COPY = {
	'lead-finder': {
		badge: __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ),
		title: __( 'B2B Lead Finder & Autopilot Pipeline', 'ai-marketing-expert' ),
		desc: __(
			'Discover verified B2B decision-makers by role, industry, location, and company size with real-time DNS MX verification, CRM deduplication, and automated daily lead collection.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Instant AI B2B prospect discovery by job title, industry & location', 'ai-marketing-expert' ),
			__( '1-click import into segmented subscriber lists & tags', 'ai-marketing-expert' ),
			__( 'Autopilot pipeline that finds & verifies fresh leads daily', 'ai-marketing-expert' ),
			__( 'Real-time DNS MX verification before adding to your CRM', 'ai-marketing-expert' ),
		],
	},
	automations: {
		badge: __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ),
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
		badge: __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ),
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
		badge: __( 'Pro Add-on', 'ai-marketing-expert' ),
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
			'Split-test two subject lines automatically (50/50) with AI winner analysis in the separate AI Marketing Expert Pro add-on.',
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

	if ( inline ) {
		return (
			<div
				style={ {
					marginTop: '12px',
					padding: '12px 16px',
					borderRadius: '8px',
					background: 'linear-gradient(90deg, #fff1f2 0%, #fff7ed 100%)',
					border: '1px solid #fecdd3',
					borderLeft: '4px solid #be123c',
					fontSize: '13px',
					lineHeight: 1.5,
					color: '#4c0519',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					gap: '14px',
					flexWrap: 'wrap',
				} }
			>
				<div style={ { flex: '1 1 260px' } }>
					<span
						style={ {
							display: 'inline-block',
							padding: '2px 7px',
							marginRight: '8px',
							borderRadius: '4px',
							background: '#be123c',
							color: '#ffffff',
							fontSize: '10px',
							fontWeight: 700,
							letterSpacing: '0.05em',
							textTransform: 'uppercase',
							verticalAlign: 'middle',
						} }
					>
						{ __( 'Pro', 'ai-marketing-expert' ) }
					</span>
					<strong style={ { color: '#881337' } }>{ info.title }:</strong>{ ' ' }
					<span style={ { color: '#475569' } }>{ info.desc }</span>
				</div>
				<a
					href={ PRO_URL }
					target="_blank"
					rel="noopener noreferrer"
					style={ {
						display: 'inline-block',
						padding: '6px 13px',
						borderRadius: '6px',
						background: '#be123c',
						color: '#ffffff',
						fontSize: '12px',
						fontWeight: 600,
						whiteSpace: 'nowrap',
						textDecoration: 'none',
					} }
				>
					{ __( 'Upgrade to Pro →', 'ai-marketing-expert' ) }
				</a>
			</div>
		);
	}

	if ( compact ) {
		return (
			<Card title={ info.title }>
				<p style={ { marginTop: 0, color: '#4b5563' } }>{ info.desc }</p>
				<a
					href={ PRO_URL }
					target="_blank"
					rel="noopener noreferrer"
					className="button button-primary"
					style={ { textDecoration: 'none' } }
				>
					{ __( 'Learn More About Pro', 'ai-marketing-expert' ) }
				</a>
			</Card>
		);
	}

	return (
		<div style={ { maxWidth: '860px', margin: '12px auto 32px' } }>
			<Card>
				<div style={ { padding: '24px 20px' } }>
					<span
						style={ {
							display: 'inline-block',
							padding: '4px 12px',
							borderRadius: '999px',
							background: '#fef3c7',
							color: '#92400e',
							fontWeight: 600,
							fontSize: '12px',
							marginBottom: '12px',
						} }
					>
						{ info.badge }
					</span>
					<h2 style={ { margin: '0 0 10px', fontSize: '22px' } }>{ info.title }</h2>
					<p style={ { margin: '0 0 18px', fontSize: '14.5px', lineHeight: 1.6, color: '#4b5563' } }>
						{ info.desc }
					</p>
					{ info.bullets && info.bullets.length > 0 && (
						<ul style={ { margin: '0 0 22px', paddingLeft: '20px', lineHeight: 1.8, color: '#374151' } }>
							{ info.bullets.map( ( b, i ) => (
								<li key={ i }>{ b }</li>
							) ) }
						</ul>
					) }
					<div style={ { display: 'flex', gap: '10px', flexWrap: 'wrap' } }>
						<a
							href={ PRO_URL }
							target="_blank"
							rel="noopener noreferrer"
							className="button button-primary button-hero"
							style={ { textDecoration: 'none' } }
						>
							{ __( 'Get AI Marketing Expert Pro', 'ai-marketing-expert' ) }
						</a>
						<a
							href="https://wpthemespace.com/ai-marketing-expert-docs"
							target="_blank"
							rel="noopener noreferrer"
							className="button button-secondary button-hero"
							style={ { textDecoration: 'none' } }
						>
							{ __( 'View Documentation', 'ai-marketing-expert' ) }
						</a>
					</div>
				</div>
			</Card>
		</div>
	);
};

export default EmailProPromo;

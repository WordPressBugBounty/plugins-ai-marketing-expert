/**
 * SeoProPromo — Informational Pro Add-on Overview for SEO Analyzer extensions.
 */

import { __ } from '@wordpress/i18n';
import Card from '../../common/Card';

const PRO_URL = 'https://wpthemespace.com/ai-marketing-expert/';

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
			'Manage backlink prospects, generate personalized outreach pitches with AI, and monitor live link status in one CRM-style pipeline.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'AI-powered link prospect suggestions and outreach email drafts', 'ai-marketing-expert' ),
			__( 'Pipeline stages from prospect to contacted and live backlink', 'ai-marketing-expert' ),
			__( 'Domain authority & anchor text tracking', 'ai-marketing-expert' ),
		],
	},
	'rank-tracker': {
		title: __( 'Daily Keyword Rank Tracker', 'ai-marketing-expert' ),
		desc: __(
			'Monitor your search rankings automatically every day with historical position trend charts, winners/losers alerts, and bulk rank checks.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Automated daily WP-Cron rank tracking across target keywords', 'ai-marketing-expert' ),
			__( 'Historical ranking trend charts and position movement insights', 'ai-marketing-expert' ),
			__( 'On-demand bulk rank checks and SERP snapshot history', 'ai-marketing-expert' ),
		],
	},
	automation: {
		title: __( 'SEO Automation & Site-Wide Batch Audits', 'ai-marketing-expert' ),
		desc: __(
			'Run automated site-wide SEO audits, schedule recurring optimization tasks, and auto-audit new or updated posts on save.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Site-wide batch on-page SEO audits across all posts and pages', 'ai-marketing-expert' ),
			__( 'Hourly scheduled SEO automation jobs and health monitoring', 'ai-marketing-expert' ),
			__( 'Automatic post-save SEO audit triggers and Entity SEO schema checks', 'ai-marketing-expert' ),
		],
	},
};

const SeoProPromo = ( { feature = 'rank-tracker' } ) => {
	const info = COPY[ feature ] || COPY[ 'rank-tracker' ];

	return (
		<div style={ { maxWidth: '860px', margin: '12px auto 32px' } }>
			<Card>
				<div style={ { padding: '26px 22px', borderLeft: '4px solid #be123c' } }>
					<span
						style={ {
							display: 'inline-block',
							padding: '4px 12px',
							borderRadius: '999px',
							background: '#be123c',
							color: '#ffffff',
							fontWeight: 700,
							fontSize: '11px',
							letterSpacing: '0.04em',
							textTransform: 'uppercase',
							marginBottom: '12px',
						} }
					>
						{ __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ) }
					</span>
					<h2 style={ { margin: '0 0 10px', fontSize: '22px', color: '#881337' } }>{ info.title }</h2>
					<p style={ { margin: '0 0 18px', fontSize: '14.5px', lineHeight: 1.6, color: '#4b5563' } }>
						{ info.desc }
					</p>
					<ul style={ { margin: '0 0 22px', paddingLeft: '20px', lineHeight: 1.8, color: '#374151' } }>
						{ info.bullets.map( ( b, i ) => (
							<li key={ i }>{ b }</li>
						) ) }
					</ul>
					<div style={ { display: 'flex', gap: '10px', flexWrap: 'wrap' } }>
						<a
							href={ PRO_URL }
							target="_blank"
							rel="noopener noreferrer"
							className="button button-primary button-hero"
							style={ { textDecoration: 'none', background: '#be123c', borderColor: '#be123c' } }
						>
							{ __( 'Upgrade to AI Marketing Expert Pro →', 'ai-marketing-expert' ) }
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

export default SeoProPromo;

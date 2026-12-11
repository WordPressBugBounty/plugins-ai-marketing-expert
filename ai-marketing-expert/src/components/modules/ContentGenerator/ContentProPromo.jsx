/**
 * ContentProPromo — Informational Pro Add-on Overview & Inline Note for Content Generator.
 */

import { __ } from '@wordpress/i18n';
import Card from '../../common/Card';

const PRO_URL = 'https://wpthemespace.com/ai-marketing-expert/';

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
		title: __( 'Deep Humanize, Auto Internal Linking & SEO Plugin Sync', 'ai-marketing-expert' ),
		desc: __(
			'Polish AI drafts with structure-preserving Deep Humanize, inject contextual internal links on publish, and auto-sync Yoast/Rank Math/AIOSEO metadata in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const ContentProPromo = ( { feature = 'brand-voices', inline = false } ) => {
	const info = COPY[ feature ] || COPY[ 'brand-voices' ];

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

export default ContentProPromo;

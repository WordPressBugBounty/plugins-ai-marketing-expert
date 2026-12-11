/**
 * SocialProPromo — Informational Pro Add-on Overview & Inline Note for Social Media.
 */

import { __ } from '@wordpress/i18n';
import Card from '../../common/Card';

const PRO_URL = 'https://wpthemespace.com/ai-marketing-expert/';

const COPY = {
	calendar: {
		title: __( 'Visual Drag-and-Drop Social Calendar', 'ai-marketing-expert' ),
		desc: __(
			'Plan your entire month of social media posts on an interactive calendar, drag and drop scheduled posts across dates, and manage multi-platform publishing queues effortlessly.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Monthly visual calendar view across Facebook, Instagram, LinkedIn & X', 'ai-marketing-expert' ),
			__( 'Drag-and-drop rescheduling with automatic queue updates', 'ai-marketing-expert' ),
			__( 'Color-coded platform & status badges at a glance', 'ai-marketing-expert' ),
		],
	},
	repurpose: {
		title: __( '1-Click Blog-to-Social AI Repurposer', 'ai-marketing-expert' ),
		desc: __(
			'Turn any published WordPress blog post or WooCommerce product into platform-tailored social posts for Facebook, Instagram, LinkedIn, and X in one click.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Instant multi-platform caption & hashtag generation from any post', 'ai-marketing-expert' ),
			__( 'AI social image & image-caption generation built in', 'ai-marketing-expert' ),
			__( 'Schedule or publish all repurposed variants directly to connected accounts', 'ai-marketing-expert' ),
		],
	},
	'auto-share': {
		title: __( 'Auto-Share on Post & Product Publish', 'ai-marketing-expert' ),
		desc: __(
			'Automatically generate AI captions and publish or schedule social posts whenever a new blog post or WooCommerce product goes live in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const SocialProPromo = ( { feature = 'calendar', inline = false } ) => {
	const info = COPY[ feature ] || COPY.calendar;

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

export default SocialProPromo;

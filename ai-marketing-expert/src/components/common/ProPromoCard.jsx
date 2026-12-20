/**
 * ProPromoCard — Unified, WP.org-compliant informational Pro Add-on overview & inline note.
 *
 * Purely informational: contains zero locked code, disabled controls, or license checks.
 */

import { __ } from '@wordpress/i18n';
import Card from './Card';

export const getProUrl = ( medium = 'promo', campaign = 'pro_addon' ) => {
	const params = new URLSearchParams( {
		utm_source: 'wp_plugin',
		utm_medium: medium,
		utm_campaign: campaign,
	} );
	return `https://wpthemespace.com/ai-marketing-expert/?${ params.toString() }#pricing`;
};

export const DOCS_URL = 'https://wpthemespace.com/ai-marketing-expert-documentation/';

const ProPromoCard = ( {
	badge,
	title,
	description,
	bullets = [],
	highlights = [],
	medium = 'module_promo',
	campaign = 'pro_addon',
	accent = '#4338ca',
	inline = false,
	compact = false,
} ) => {
	const proHref = getProUrl( medium, campaign );

	if ( inline ) {
		return (
			<div
				className="aime-pro-inline-note"
				style={ {
					marginTop: '12px',
					padding: '12px 16px',
					borderRadius: '8px',
					background: '#f8fafc',
					border: '1px solid #e2e8f0',
					borderLeft: `3px solid ${ accent }`,
					fontSize: '13px',
					lineHeight: 1.5,
					color: '#334155',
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
							background: accent,
							color: '#ffffff',
							fontSize: '10px',
							fontWeight: 700,
							letterSpacing: '0.05em',
							textTransform: 'uppercase',
							verticalAlign: 'middle',
						} }
					>
						{ badge || __( 'Pro Add-on', 'ai-marketing-expert' ) }
					</span>
					<strong style={ { color: '#0f172a' } }>{ title }:</strong>{ ' ' }
					<span style={ { color: '#475569' } }>{ description }</span>
				</div>
				<a
					href={ proHref }
					target="_blank"
					rel="noopener noreferrer"
					style={ {
						display: 'inline-block',
						padding: '6px 12px',
						borderRadius: '6px',
						background: '#ffffff',
						border: `1px solid ${ accent }`,
						color: accent,
						fontSize: '12px',
						fontWeight: 600,
						whiteSpace: 'nowrap',
						textDecoration: 'none',
					} }
				>
					{ __( 'Learn More →', 'ai-marketing-expert' ) }
				</a>
			</div>
		);
	}

	if ( compact ) {
		return (
			<Card title={ title }>
				<p style={ { marginTop: 0, color: '#475569', lineHeight: 1.6 } }>{ description }</p>
				<a
					href={ proHref }
					target="_blank"
					rel="noopener noreferrer"
					className="button button-primary"
					style={ { textDecoration: 'none' } }
				>
					{ __( 'Explore Pro Add-on →', 'ai-marketing-expert' ) }
				</a>
			</Card>
		);
	}

	return (
		<div style={ { maxWidth: '920px', margin: '12px auto 36px' } }>
			<Card>
				<div style={ { padding: '28px 26px', borderTop: `4px solid ${ accent }` } }>
					<span
						style={ {
							display: 'inline-block',
							padding: '4px 11px',
							borderRadius: '999px',
							background: '#eef2ff',
							color: accent,
							fontWeight: 700,
							fontSize: '11px',
							letterSpacing: '0.04em',
							textTransform: 'uppercase',
							marginBottom: '12px',
						} }
					>
						{ badge || __( 'AI Marketing Expert Pro Add-on', 'ai-marketing-expert' ) }
					</span>

					<h2 style={ { margin: '0 0 10px', fontSize: '23px', lineHeight: 1.3, color: '#0f172a' } }>
						{ title }
					</h2>

					<p style={ { margin: '0 0 20px', fontSize: '14.5px', lineHeight: 1.65, color: '#475569', maxWidth: '720px' } }>
						{ description }
					</p>

					{ bullets.length > 0 && (
						<ul
							style={ {
								margin: '0 0 24px',
								padding: 0,
								listStyle: 'none',
								display: 'grid',
								gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
								gap: '10px 18px',
							} }
						>
							{ bullets.map( ( b, i ) => (
								<li
									key={ i }
									style={ {
										display: 'flex',
										alignItems: 'flex-start',
										gap: '8px',
										fontSize: '13.5px',
										lineHeight: 1.5,
										color: '#1e293b',
									} }
								>
									<span style={ { color: accent, fontWeight: 700, flexShrink: 0 } } aria-hidden="true">✓</span>
									<span>{ b }</span>
								</li>
							) ) }
						</ul>
					) }

					<div style={ { display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' } }>
						<a
							href={ proHref }
							target="_blank"
							rel="noopener noreferrer"
							className="button button-primary button-hero"
							style={ { textDecoration: 'none', background: accent, borderColor: accent } }
						>
							{ __( 'Explore AI Marketing Expert Pro →', 'ai-marketing-expert' ) }
						</a>
						<a
							href={ DOCS_URL }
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

			{ highlights.length > 0 && (
				<div
					style={ {
						display: 'grid',
						gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
						gap: '14px',
						marginTop: '16px',
					} }
				>
					{ highlights.map( ( item, idx ) => (
						<Card key={ idx }>
							<div style={ { padding: '16px 18px' } }>
								<h3 style={ { margin: '0 0 6px', fontSize: '14.5px', fontWeight: 600, color: '#0f172a' } }>
									{ item.title }
								</h3>
								<p style={ { margin: 0, fontSize: '13px', lineHeight: 1.55, color: '#475569' } }>
									{ item.description }
								</p>
							</div>
						</Card>
					) ) }
				</div>
			) }
		</div>
	);
};

export default ProPromoCard;

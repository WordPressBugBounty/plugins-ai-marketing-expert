/**
 * ChatbotProPromo — Informational Pro Add-on Inline Notes for AI Chatbot extensions.
 */

import { __ } from '@wordpress/i18n';

const PRO_URL = 'https://wpthemespace.com/ai-marketing-expert/';

const COPY = {
	'woo-a2ui': {
		title: __( 'Interactive WooCommerce AI Shopping Assistant', 'ai-marketing-expert' ),
		desc: __(
			'Turn your chatbot into a 24/7 sales assistant — index your WooCommerce catalog to show interactive product cards, 1-click Add-to-Cart & Buy Now buttons, and instant Order Tracking right inside chat with AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'takeover-export': {
		title: __( 'Live Human Takeover & Transcript Export', 'ai-marketing-expert' ),
		desc: __(
			'Escalate live visitor chats to human agents and export full conversation transcripts to CSV in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const ChatbotProPromo = ( { feature = 'woo-a2ui' } ) => {
	const info = COPY[ feature ] || COPY[ 'woo-a2ui' ];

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
};

export default ChatbotProPromo;

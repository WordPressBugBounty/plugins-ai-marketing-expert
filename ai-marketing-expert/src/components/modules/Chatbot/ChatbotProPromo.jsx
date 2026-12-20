/**
 * ChatbotProPromo — Informational Pro Add-on Inline Notes for AI Chatbot extensions.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

const COPY = {
	'woo-a2ui': {
		badge: __( 'WooCommerce · Pro Add-on', 'ai-marketing-expert' ),
		title: __( 'WooCommerce AI Shopping Assistant', 'ai-marketing-expert' ),
		desc: __(
			'Turn your chatbot into a 24/7 sales assistant — automatically suggest your WooCommerce products with images & live prices, let shoppers click Add to Cart or Buy Now inside chat, and check order status instantly.',
			'ai-marketing-expert'
		),
	},
	'takeover-export': {
		title: __( 'Live Human Takeover & Transcript Export', 'ai-marketing-expert' ),
		desc: __(
			'Escalate live visitor chats to human agents with custom join messages and export full conversation transcripts to CSV in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'takeover-woo': {
		badge: __( 'WooCommerce · Pro Add-on', 'ai-marketing-expert' ),
		title: __( 'Live Human Takeover & WooCommerce Product Cards', 'ai-marketing-expert' ),
		desc: __(
			'Jump into live shopper chats as a human agent, recommend WooCommerce products with instant Add to Cart & Buy Now buttons, track orders in chat, and export transcripts in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'proactive-nudge': {
		title: __( 'Proactive Greeting Nudge', 'ai-marketing-expert' ),
		desc: __(
			'Automatically pop up a timed greeting bubble above the chat launcher to boost visitor engagement in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'woo-buy-now': {
		title: __( 'WooCommerce Buy Now & White-Label Branding', 'ai-marketing-expert' ),
		desc: __(
			'Enable direct checkout links on chatbot product cards and hide "Powered by" branding in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const ChatbotProPromo = ( { feature = 'woo-a2ui', inline = true } ) => {
	const info = COPY[ feature ] || COPY[ 'woo-a2ui' ];

	return (
		<ProPromoCard
			badge={ info.badge }
			title={ info.title }
			description={ info.desc }
			medium={ `chatbot_${ feature }` }
			campaign="chatbot_pro"
			accent="#7C3AED"
			inline={ inline }
		/>
	);
};

export default ChatbotProPromo;

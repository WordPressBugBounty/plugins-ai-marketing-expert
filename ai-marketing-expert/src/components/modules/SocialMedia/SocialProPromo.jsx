/**
 * SocialProPromo — Informational Pro Add-on Overview & Inline Note for Social Media.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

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
		title: __( 'Auto-Share on Publish & Evergreen Queue', 'ai-marketing-expert' ),
		desc: __(
			'Automatically generate AI captions on new WordPress post or WooCommerce product publish, and recycle evergreen posts on a schedule in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'ai-image': {
		title: __( 'AI Social Image Generator', 'ai-marketing-expert' ),
		desc: __(
			'Generate custom social media graphics directly inside the composer with AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const SocialProPromo = ( { feature = 'calendar', inline = false } ) => {
	const info = COPY[ feature ] || COPY.calendar;

	return (
		<ProPromoCard
			title={ info.title }
			description={ info.desc }
			bullets={ info.bullets || [] }
			medium={ `social_${ feature }` }
			campaign="social_pro"
			accent="#0E7490"
			inline={ inline }
		/>
	);
};

export default SocialProPromo;

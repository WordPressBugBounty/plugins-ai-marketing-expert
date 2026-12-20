/**
 * AnalyticsProPromo — Informational Pro Add-on Overview & Inline Notes for Site Analytics.
 *
 * Purely informational: zero locked code, zero disabled inputs, zero license checks.
 */

import { __ } from '@wordpress/i18n';
import ProPromoCard from '../../common/ProPromoCard';

const COPY = {
	live: {
		title: __( 'Live Real-Time Visitors Monitor', 'ai-marketing-expert' ),
		desc: __(
			'Watch visitors on your WordPress site right now — see live active user counts, which exact pages they are reading, and where they are visiting from with auto-refresh.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Real-time active visitor count updated automatically every 15 seconds', 'ai-marketing-expert' ),
			__( 'Live active pages table showing who is reading what right now', 'ai-marketing-expert' ),
			__( 'Live country & city origin breakdown for active visitors', 'ai-marketing-expert' ),
			__( '100% privacy-first, cookieless tracking with zero external API latency', 'ai-marketing-expert' ),
		],
	},
	yesterday: {
		title: __( 'Yesterday Report & Day-over-Day Comparison', 'ai-marketing-expert' ),
		desc: __(
			'Review yesterday\'s complete hourly traffic breakdown and compare Today vs. Yesterday side by side with automatic growth indicators.',
			'ai-marketing-expert'
		),
		bullets: [
			__( 'Full 24-hour yesterday traffic timeline chart & KPIs', 'ai-marketing-expert' ),
			__( 'Automatic Today vs. Yesterday comparison badges', 'ai-marketing-expert' ),
			__( 'Yesterday\'s top performing pages, referrers, and visitor countries', 'ai-marketing-expert' ),
		],
	},
	cities: {
		title: __( 'City-Level Visitor Breakdown', 'ai-marketing-expert' ),
		desc: __(
			'Drill down beyond countries to see the exact cities your visitors come from (e.g. Dhaka, London, New York) in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
	'ai-insights': {
		title: __( 'AI Traffic Insights & Growth Recommendations', 'ai-marketing-expert' ),
		desc: __(
			'Let AI analyze your top pages, traffic sources, and audience geography to suggest high-impact SEO & content opportunities in AI Marketing Expert Pro.',
			'ai-marketing-expert'
		),
	},
};

const AnalyticsProPromo = ( { feature = 'live', inline = false } ) => {
	const info = COPY[ feature ] || COPY.live;

	return (
		<ProPromoCard
			title={ info.title }
			description={ info.desc }
			bullets={ info.bullets || [] }
			medium={ `analytics_${ feature }` }
			campaign="site_analytics_pro"
			accent="#2563EB"
			inline={ inline }
		/>
	);
};

export default AnalyticsProPromo;

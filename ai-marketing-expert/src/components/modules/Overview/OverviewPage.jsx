/**
 * Dashboard home page - executive command center aggregating all modules.
 */

import { useState, useEffect, useMemo } from '@wordpress/element';
import { __, _n, sprintf } from '@wordpress/i18n';
import { Button } from '@aime/wp-components';
import {
	ResponsiveContainer,
	AreaChart, Area,
	XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';

import Card from '../../common/Card';
import Loader from '../../common/Loader';
import Notice from '../../common/Notice';
import EmptyState from '../../common/EmptyState';
import useApi from '../../../hooks/useApi';
import { apiGet } from '../../../utils/api';
import { menuUrl } from '../../../utils/menuUrl';

/**
 * Room wayfinding colours matching --aime-room-* tokens in src/styles/global.scss.
 */
const ROOM = {
	email:    '#BE123C',
	content:  '#4338CA',
	seo:      '#B45309',
	chatbot:  '#7C3AED',
	social:   '#0E7490',
	analytics: '#2563EB',
	workflow: '#1B5E20',
};

const CHART_GRID   = '#e7efe8';
const CHART_TICK   = '#4b614e';
const CHART_CURSOR = '#7c9a80';

const SERIES = [ 'email', 'content', 'seo', 'chatbot', 'social' ];
const RANGES = [ 7, 30, 90 ];

const PROVIDER_LABELS = {
	google_ai:  'Google AI',
	gemini:     'Google AI',
	openai:     'OpenAI',
	anthropic:  'Anthropic',
	claude:     'Anthropic',
	openrouter: 'OpenRouter',
	deepseek:   'DeepSeek',
	groq:       'Groq',
};

const formatProviderName = ( raw ) => {
	if ( ! raw ) return '';
	const key = String( raw ).toLowerCase();
	if ( PROVIDER_LABELS[ key ] ) return PROVIDER_LABELS[ key ];
	return key.replace( /[_-]+/g, ' ' ).replace( /\b\w/g, ( c ) => c.toUpperCase() );
};

const formatCompactTokens = ( n ) => {
	const num = Number( n || 0 );
	if ( num >= 1000000 ) return `${ ( num / 1000000 ).toFixed( 2 ) }M`;
	if ( num >= 1000 ) return `${ ( num / 1000 ).toFixed( 1 ) }K`;
	return num.toLocaleString();
};

const formatAxisTick = ( value ) => {
	const num = Number( value || 0 );
	if ( num >= 1000000 ) {
		const m = num / 1000000;
		return `${ Number.isInteger( m ) ? m : m.toFixed( 1 ).replace( /\.0$/, '' ) }M`;
	}
	if ( num >= 1000 ) {
		const k = num / 1000;
		return `${ Number.isInteger( k ) ? k : k.toFixed( 1 ).replace( /\.0$/, '' ) }K`;
	}
	return String( Math.round( num ) );
};

const formatUsd = ( amount, partial = false ) => {
	const val = Number( amount || 0 );
	if ( val === 0 && ! partial ) return '$0.00';
	const formatted = val > 0 && val < 0.01 ? '<$0.01' : `$${ val.toFixed( 2 ) }`;
	return partial ? `${ formatted }+` : formatted;
};

/**
 * Micro SVG sparkline for executive KPI cards.
 * Renders a crisp, smooth trend line with a soft vertical fill gradient.
 */
const MicroSparkline = ( { values = [], color = '#1B5E20', id = 'spark' } ) => {
	const points = Array.isArray( values ) && values.length >= 2 ? values : [ 0, 0, 0, 0, 0 ];
	const width = 92;
	const height = 30;
	const padY = 4;
	const max = Math.max( ...points, 1 );
	const min = Math.min( ...points, 0 );
	const span = Math.max( max - min, 1 );

	const coords = points.map( ( v, i ) => {
		const x = ( i / Math.max( 1, points.length - 1 ) ) * width;
		const y = height - padY - ( ( v - min ) / span ) * ( height - padY * 2 );
		return [ Number( x.toFixed( 1 ) ), Number( y.toFixed( 1 ) ) ];
	} );

	const linePath = coords
		.map( ( [ x, y ], idx ) => ( idx === 0 ? `M${ x },${ y }` : `L${ x },${ y }` ) )
		.join( ' ' );
	const areaPath = `${ linePath } L${ width },${ height } L0,${ height } Z`;
	const hasSignal = points.some( ( v ) => v > 0 );

	return (
		<svg
			className="aime-kpi-spark"
			width={ width }
			height={ height }
			viewBox={ `0 0 ${ width } ${ height }` }
			aria-hidden="true"
		>
			<defs>
				<linearGradient id={ `aime-spark-${ id }` } x1="0" y1="0" x2="0" y2="1">
					<stop offset="0%" stopColor={ color } stopOpacity={ hasSignal ? 0.22 : 0.06 } />
					<stop offset="100%" stopColor={ color } stopOpacity={ 0 } />
				</linearGradient>
			</defs>
			<path d={ areaPath } fill={ `url(#aime-spark-${ id })` } />
			<path
				d={ linePath }
				fill="none"
				stroke={ hasSignal ? color : '#b8c9ba' }
				strokeWidth="1.75"
				strokeLinecap="round"
				strokeLinejoin="round"
			/>
		</svg>
	);
};

/**
 * Compact period-over-period growth pill (+12% ▲ / -4% ▼).
 * Never displays a misleading upward percentage when the displayed figure is 0.
 */
const GrowthPill = ( { metric, hideWhenZeroValue = false, currentDisplayValue = null } ) => {
	if ( ! metric || metric.percent === null || metric.percent === undefined ) {
		return null;
	}
	if ( hideWhenZeroValue && Number( currentDisplayValue || 0 ) === 0 ) {
		return null;
	}
	const dir = metric.direction || 'flat';
	const arrow = dir === 'up' ? '▲' : dir === 'down' ? '▼' : '•';
	const sign = metric.percent > 0 ? '+' : '';
	return (
		<span
			className={ `aime-kpi-trend aime-kpi-trend--${ dir }` }
			title={ sprintf(
				/* translators: 1: current 30-day count, 2: previous 30-day count. */
				__( 'Last 30d: %1$s vs previous 30d: %2$s', 'ai-marketing-expert' ),
				Number( metric.current || 0 ).toLocaleString(),
				Number( metric.previous || 0 ).toLocaleString()
			) }
		>
			<span className="aime-kpi-trend__arrow" aria-hidden="true">{ arrow }</span>
			{ `${ sign }${ metric.percent }%` }
		</span>
	);
};

/**
 * Custom Recharts tooltip listing active series top-down with total.
 */
const ActivityTooltip = ( { active, payload, label } ) => {
	if ( ! active || ! payload?.length ) {
		return null;
	}

	const total = payload.reduce( ( sum, entry ) => sum + Number( entry.value || 0 ), 0 );

	return (
		<div className="aime-chart-tooltip">
			<div className="aime-chart-tooltip__date">{ label }</div>
			<ul className="aime-chart-tooltip__list">
				{ [ ...payload ].reverse().map( ( entry ) => (
					<li key={ entry.dataKey } className="aime-chart-tooltip__row">
						<span className="aime-chart-tooltip__dot" style={ { backgroundColor: entry.color || entry.stroke } } />
						<span className="aime-chart-tooltip__name">{ entry.name }</span>
						<span className="aime-chart-tooltip__value">{ Number( entry.value || 0 ).toLocaleString() }</span>
					</li>
				) ) }
			</ul>
			{ payload.length > 1 && (
				<div className="aime-chart-tooltip__total">
					<span>{ __( 'Total', 'ai-marketing-expert' ) }</span>
					<span>{ total.toLocaleString() }</span>
				</div>
			) }
		</div>
	);
};

/**
 * Multi-series marketing activity chart supporting optional single-module focus.
 */
const ActivityChart = ( { data, labels, activeSeries, useSqrtScale = false, height = 270 } ) => {
	const visibleKeys = activeSeries ? [ activeSeries ] : SERIES;

	const renderNonZeroDot = ( key ) => ( props ) => {
		const { cx, cy, payload, index } = props;
		if ( ! Number.isFinite( cx ) || ! Number.isFinite( cy ) ) {
			return null;
		}
		const val = Number( payload?.[ key ] || 0 );
		if ( val <= 0 ) {
			return null;
		}
		return (
			<circle
				key={ `${ key }-dot-${ index }` }
				cx={ cx }
				cy={ cy }
				r={ 2.5 }
				fill={ ROOM[ key ] }
				stroke="#ffffff"
				strokeWidth={ 1.25 }
			/>
		);
	};

	return (
		<ResponsiveContainer width="100%" height={ height }>
			<AreaChart data={ data } margin={ { top: 10, right: 12, left: 2, bottom: 0 } }>
				<defs>
					{ SERIES.map( ( key ) => (
						<linearGradient key={ key } id={ `aime-area-${ key }` } x1="0" y1="0" x2="0" y2="1">
							<stop offset="0%" stopColor={ ROOM[ key ] } stopOpacity={ activeSeries ? 0.34 : 0.42 } />
							<stop offset="100%" stopColor={ ROOM[ key ] } stopOpacity={ 0.04 } />
						</linearGradient>
					) ) }
				</defs>
				<CartesianGrid vertical={ false } stroke={ CHART_GRID } strokeDasharray="3 3" />
				<XAxis
					dataKey="date"
					tickLine={ false }
					axisLine={ false }
					minTickGap={ 26 }
					tick={ { fontSize: 11, fill: CHART_TICK } }
				/>
				<YAxis
					scale={ useSqrtScale ? 'sqrt' : 'auto' }
					domain={ [ 0, 'auto' ] }
					allowDecimals={ false }
					tickLine={ false }
					axisLine={ false }
					width={ 46 }
					tickFormatter={ formatAxisTick }
					tick={ { fontSize: 11, fill: CHART_TICK } }
				/>
				<Tooltip
					content={ <ActivityTooltip /> }
					cursor={ { stroke: CHART_CURSOR, strokeDasharray: '3 3' } }
				/>
				{ visibleKeys.map( ( key ) => (
					<Area
						key={ key }
						type="monotone"
						dataKey={ key }
						name={ labels[ key ] }
						stackId={ activeSeries ? undefined : 'activity' }
						stroke={ ROOM[ key ] }
						strokeWidth={ activeSeries ? 2 : 1.6 }
						fill={ `url(#aime-area-${ key })` }
						dot={ renderNonZeroDot( key ) }
						activeDot={ { r: 4, strokeWidth: 1.5, stroke: '#ffffff' } }
					/>
				) ) }
			</AreaChart>
		</ResponsiveContainer>
	);
};

const OverviewPage = () => {
	const { get, loading } = useApi();
	const [ stats, setStats ] = useState( null );
	const [ error, setError ] = useState( null );
	const [ aiProviderCount, setAiProviderCount ] = useState( null );
	const [ smtpConnectionCount, setSmtpConnectionCount ] = useState( null );
	const [ connectionsFailed, setConnectionsFailed ] = useState( false );
	const [ activityTrends, setActivityTrends ] = useState( [] );
	const [ trendsFailed, setTrendsFailed ] = useState( false );
	const [ trendsLoading, setTrendsLoading ] = useState( true );
	const [ rangeDays, setRangeDays ] = useState( 30 );
	const [ activeSeries, setActiveSeries ] = useState( null );
	const [ balancedScale, setBalancedScale ] = useState( true );
	const [ checklistDismissed, setChecklistDismissed ] = useState( () => {
		try {
			return window.localStorage.getItem( 'aime:quickstart-dismissed' ) === '1';
		} catch ( e ) {
			return false;
		}
	} );

	const dismissChecklist = () => {
		setChecklistDismissed( true );
		try {
			window.localStorage.setItem( 'aime:quickstart-dismissed', '1' );
		} catch ( e ) {
			// Ignore storage errors.
		}
	};

	useEffect( () => {
		loadStats();
		loadConnectionCounts();
	}, [] );

	useEffect( () => {
		loadActivityTrends( rangeDays );
	}, [ rangeDays ] );

	const loadStats = async () => {
		try {
			const data = await get( '/dashboard/stats' );
			setStats( data );
		} catch ( err ) {
			setError( err.message || __( 'Could not load your dashboard stats. Reload the page to try again.', 'ai-marketing-expert' ) );
		}
	};

	const loadActivityTrends = async ( days ) => {
		setTrendsLoading( true );
		setTrendsFailed( false );
		try {
			const data = await get( '/dashboard/activity-trends', { days } );
			setActivityTrends( Array.isArray( data ) ? data : [] );
		} catch ( e ) {
			setActivityTrends( [] );
			setTrendsFailed( true );
		} finally {
			setTrendsLoading( false );
		}
	};

	const loadConnectionCounts = async () => {
		const [ aiResult, smtpResult ] = await Promise.allSettled( [
			apiGet( '/ai/connections' ),
			apiGet( '/email/smtp' ),
		] );

		if ( aiResult.status === 'fulfilled' ) {
			setAiProviderCount( Array.isArray( aiResult.value?.connections ) ? aiResult.value.connections.length : 0 );
		}
		if ( smtpResult.status === 'fulfilled' ) {
			setSmtpConnectionCount( Array.isArray( smtpResult.value ) ? smtpResult.value.length : 0 );
		}
		if ( aiResult.status === 'rejected' || smtpResult.status === 'rejected' ) {
			setConnectionsFailed( true );
		}
	};

	// Extract recent 14-point sparkline series per module from activityTrends.
	const sparks = useMemo( () => {
		const slice = activityTrends.slice( -14 );
		const pick = ( key ) => slice.map( ( row ) => Number( row?.[ key ] || 0 ) );
		return {
			email:   pick( 'email' ),
			content: pick( 'content' ),
			seo:     pick( 'seo' ),
			chatbot: pick( 'chatbot' ),
		};
	}, [ activityTrends ] );

	const maxActivityVal = useMemo( () => {
		const keys = activeSeries ? [ activeSeries ] : SERIES;
		return activityTrends.reduce( ( peak, row ) => {
			const total = keys.reduce( ( sum, k ) => sum + Number( row?.[ k ] || 0 ), 0 );
			return Math.max( peak, total );
		}, 0 );
	}, [ activityTrends, activeSeries ] );

	const hasHighSpike = maxActivityVal >= 100;
	const useSqrtScale = hasHighSpike && balancedScale;

	if ( loading && ! stats ) {
		return <Loader variant="dashboard" text={ __( 'Loading dashboard…', 'ai-marketing-expert' ) } />;
	}

	const email          = stats?.modules?.[ 'email-marketing' ] || {};
	const content        = stats?.modules?.[ 'content-generator' ] || {};
	const chatbot        = stats?.modules?.chatbot || {};
	const social         = stats?.modules?.[ 'social-media' ] || {};
	const seo            = stats?.modules?.seo || {};
	const siteAnalytics  = stats?.modules?.[ 'site-analytics' ] || {};
	const workflow       = stats?.modules?.[ 'workflow-automation' ] || {};
	const needsAttention = Array.isArray( stats?.needs_attention ) ? stats.needs_attention : [];
	const growth         = stats?.growth || {};
	const aiUsage        = stats?.ai_usage || {};

	const connectionsLoaded     = connectionsFailed || ( aiProviderCount !== null && smtpConnectionCount !== null );
	const showAiProviderConnect = aiProviderCount === 0;
	const showSmtpConnect       = smtpConnectionCount === 0;
	const needsFirstSetup       = connectionsLoaded && showAiProviderConnect;
	const hasAnyActivity        = Number( content.published_articles || 0 ) > 0
		|| Number( content.draft_articles || 0 ) > 0
		|| Number( chatbot.total_conversations || 0 ) > 0
		|| Number( email.total_contacts || 0 ) > 0
		|| Number( seo.total_audits || 0 ) > 0;
	const allStepsDone          = ! showAiProviderConnect && ! showSmtpConnect && hasAnyActivity;
	const showQuickStart        = connectionsLoaded && ! checklistDismissed && ! allStepsDone;

	const seriesLabels = {
		email:   __( 'Email', 'ai-marketing-expert' ),
		content: __( 'Content', 'ai-marketing-expert' ),
		seo:     __( 'SEO', 'ai-marketing-expert' ),
		chatbot: __( 'Chatbot', 'ai-marketing-expert' ),
		social:  __( 'Social', 'ai-marketing-expert' ),
	};

	const avgSeoScore = Math.round( parseFloat( seo.avg_score || content.avg_seo_score || 0 ) );
	const totalContacts = Number( email.total_contacts || 0 );
	const publishedArticles = Number( content.published_articles || 0 );
	const draftArticles = Number( content.draft_articles || 0 );
	const chatbotLeads = Number( chatbot.leads_captured || 0 );
	const chatbotConvos = Number( chatbot.total_conversations || 0 );

	const kpiCards = [
		{
			key: 'subscribers',
			label: __( 'Subscribers', 'ai-marketing-expert' ),
			value: totalContacts.toLocaleString(),
			sub: sprintf(
				/* translators: 1: active contacts, 2: total campaigns. */
				__( '%1$s active · %2$s campaigns', 'ai-marketing-expert' ),
				Number( email.active_contacts || 0 ).toLocaleString(),
				Number( email.total_campaigns || 0 ).toLocaleString()
			),
			metric: growth.subscribers,
			rawVal: totalContacts,
			spark: sparks.email,
			color: ROOM.email,
			href: menuUrl( 'email' ),
		},
		{
			key: 'articles',
			label: __( 'Published Articles', 'ai-marketing-expert' ),
			value: publishedArticles.toLocaleString(),
			sub: sprintf(
				/* translators: 1: draft count, 2: avg SEO score. */
				__( '%1$s drafts · %2$s%% avg SEO', 'ai-marketing-expert' ),
				draftArticles.toLocaleString(),
				Math.round( parseFloat( content.avg_seo_score || 0 ) )
			),
			metric: growth.articles,
			rawVal: publishedArticles,
			spark: sparks.content,
			color: ROOM.content,
			href: menuUrl( 'content' ),
		},
		{
			key: 'seo',
			label: __( 'Avg SEO Score', 'ai-marketing-expert' ),
			value: `${ avgSeoScore }%`,
			sub: sprintf(
				/* translators: 1: total audits, 2: total keywords. */
				__( '%1$s audits · %2$s keywords', 'ai-marketing-expert' ),
				Number( seo.total_audits || 0 ).toLocaleString(),
				Number( seo.total_keywords || 0 ).toLocaleString()
			),
			metric: growth.audits,
			rawVal: Number( seo.total_audits || 0 ),
			spark: sparks.seo,
			color: ROOM.seo,
			href: menuUrl( 'seo' ),
		},
		{
			key: 'chatbot',
			label: chatbotLeads > 0 ? __( 'Chatbot Leads', 'ai-marketing-expert' ) : __( 'Chatbot Chats', 'ai-marketing-expert' ),
			value: ( chatbotLeads > 0 ? chatbotLeads : chatbotConvos ).toLocaleString(),
			sub: sprintf(
				/* translators: 1: conversations count, 2: bots count. */
				__( '%1$s chats · %2$s bots', 'ai-marketing-expert' ),
				chatbotConvos.toLocaleString(),
				Number( chatbot.total_bots || 0 ).toLocaleString()
			),
			metric: chatbotLeads > 0 ? growth.leads : growth.conversations,
			rawVal: chatbotLeads > 0 ? chatbotLeads : chatbotConvos,
			spark: sparks.chatbot,
			color: ROOM.chatbot,
			href: menuUrl( 'chatbot' ),
		},
	];

	const moduleDirectory = [
		{
			key: 'email',
			title: __( 'Email Marketing', 'ai-marketing-expert' ),
			color: ROOM.email,
			href: menuUrl( 'email' ),
			summary: sprintf(
				/* translators: 1: subscribers count, 2: open rate percentage. */
				__( '%1$s subscribers · %2$s%% open rate · %3$s sent.', 'ai-marketing-expert' ),
				totalContacts.toLocaleString(),
				parseFloat( email.open_rate || 0 ).toFixed( 1 ),
				Number( email.emails_sent || 0 ).toLocaleString()
			),
		},
		{
			key: 'content',
			title: __( 'Content Generator', 'ai-marketing-expert' ),
			color: ROOM.content,
			href: menuUrl( 'content' ),
			summary: sprintf(
				/* translators: 1: published count, 2: draft count, 3: total words. */
				__( '%1$s published · %2$s drafts · %3$s words.', 'ai-marketing-expert' ),
				publishedArticles.toLocaleString(),
				draftArticles.toLocaleString(),
				Number( content.total_words || 0 ).toLocaleString()
			),
		},
		{
			key: 'seo',
			title: __( 'SEO Analyzer', 'ai-marketing-expert' ),
			color: ROOM.seo,
			href: menuUrl( 'seo' ),
			summary: Number( seo.tracked_keywords || 0 ) > 0
				? sprintf(
					/* translators: 1: audits count, 2: avg score, 3: tracked keywords. */
					__( '%1$s audits · %2$s%% avg score · %3$s tracked.', 'ai-marketing-expert' ),
					Number( seo.total_audits || 0 ).toLocaleString(),
					avgSeoScore,
					Number( seo.tracked_keywords || 0 ).toLocaleString()
				)
				: sprintf(
					/* translators: 1: audits count, 2: avg score, 3: saved keywords. */
					__( '%1$s audits · %2$s%% avg score · %3$s keywords.', 'ai-marketing-expert' ),
					Number( seo.total_audits || 0 ).toLocaleString(),
					avgSeoScore,
					Number( seo.total_keywords || 0 ).toLocaleString()
				),
		},
		{
			key: 'chatbot',
			title: __( 'AI Chatbot', 'ai-marketing-expert' ),
			color: ROOM.chatbot,
			href: menuUrl( 'chatbot' ),
			summary: sprintf(
				/* translators: 1: bots count, 2: messages count, 3: leads count. */
				__( '%1$s bots · %2$s messages · %3$s leads.', 'ai-marketing-expert' ),
				Number( chatbot.total_bots || 0 ).toLocaleString(),
				Number( chatbot.total_messages || 0 ).toLocaleString(),
				chatbotLeads.toLocaleString()
			),
		},
		{
			key: 'social',
			title: __( 'Social Media', 'ai-marketing-expert' ),
			color: ROOM.social,
			href: menuUrl( 'social' ),
			summary: sprintf(
				/* translators: 1: connected accounts, 2: scheduled posts, 3: published this month. */
				__( '%1$s accounts · %2$s scheduled · %3$s published.', 'ai-marketing-expert' ),
				Number( social.total_accounts || 0 ).toLocaleString(),
				Number( social.scheduled_posts || 0 ).toLocaleString(),
				Number( social.published_this_month || 0 ).toLocaleString()
			),
		},
		{
			key: 'analytics',
			title: __( 'Site Analytics', 'ai-marketing-expert' ),
			color: ROOM.analytics,
			href: menuUrl( 'analytics' ),
			summary: sprintf(
				/* translators: 1: today visitors, 2: today pageviews. */
				__( '%1$s visitors today · %2$s pageviews · cookieless.', 'ai-marketing-expert' ),
				Number( siteAnalytics.today_visitors || 0 ).toLocaleString(),
				Number( siteAnalytics.today_pageviews || 0 ).toLocaleString()
			),
		},
		stats?.modules?.[ 'workflow-automation' ]
			? {
				key: 'workflow',
				title: __( 'Workflow Automation', 'ai-marketing-expert' ),
				color: ROOM.workflow,
				href: menuUrl( 'workflow-automation' ),
				summary: sprintf(
					/* translators: 1: active workflows, 2: runs in last 30 days. */
					__( '%1$s active workflows · %2$s runs in 30d.', 'ai-marketing-expert' ),
					Number( workflow.active_workflows || 0 ).toLocaleString(),
					Number( workflow.runs_last_30_days || 0 ).toLocaleString()
				),
			}
			: {
				key: 'workflow',
				title: __( 'Workflow Automation', 'ai-marketing-expert' ),
				badge: __( 'Pro Add-on', 'ai-marketing-expert' ),
				color: ROOM.workflow,
				href: menuUrl( 'workflow-automation' ),
				summary: __( 'Visual drag-and-drop marketing automations, WooCommerce cart recovery & AI workflows.', 'ai-marketing-expert' ),
			},
	];

	const aiCalls = Number( aiUsage.calls || 0 );
	const aiSuccessRate = aiCalls > 0
		? Math.round( ( Number( aiUsage.successes || 0 ) / aiCalls ) * 100 )
		: 0;

	return (
		<div className="aime-overview aime-overview--v2">
			{ /* ── Top Command Header ──────────────────────────────────── */ }
			<header className="aime-dash-topbar">
				<div className="aime-dash-topbar__left">
					<h1 className="aime-dash-title">{ __( 'Dashboard', 'ai-marketing-expert' ) }</h1>
				</div>

				<div className="aime-dash-topbar__right">
					<div className="aime-dash-status-pills" aria-label={ __( 'Connection status', 'ai-marketing-expert' ) }>
						<a
							href={ menuUrl( 'ai-providers' ) }
							className={ `aime-status-pill${ aiProviderCount === 0 ? ' is-warn' : '' }` }
						>
							<span className="aime-status-pill__dot" aria-hidden="true" />
							{ aiProviderCount === null
								? __( 'AI Providers', 'ai-marketing-expert' )
								: sprintf(
									/* translators: %d: number of configured AI providers. */
									_n( '%d AI Provider', '%d AI Providers', aiProviderCount, 'ai-marketing-expert' ),
									aiProviderCount
								) }
						</a>
						<a
							href={ `${ menuUrl( 'email' ) }#smtp` }
							className={ `aime-status-pill${ smtpConnectionCount === 0 ? ' is-warn' : '' }` }
						>
							<span className="aime-status-pill__dot" aria-hidden="true" />
							{ smtpConnectionCount === null
								? __( 'SMTP', 'ai-marketing-expert' )
								: sprintf(
									/* translators: %d: number of configured SMTP connections. */
									__( '%d SMTP', 'ai-marketing-expert' ),
									smtpConnectionCount
								) }
						</a>
					</div>

					<div className="aime-range-toggle" role="group" aria-label={ __( 'Activity date range', 'ai-marketing-expert' ) }>
						{ RANGES.map( ( days ) => (
							<button
								key={ days }
								type="button"
								className={ `aime-range-toggle__btn${ days === rangeDays ? ' is-active' : '' }` }
								aria-pressed={ days === rangeDays }
								onClick={ () => setRangeDays( days ) }
							>
								{ `${ days }d` }
							</button>
						) ) }
					</div>
				</div>
			</header>

			{ error && <Notice type="error" message={ error } /> }

			{ /* ── Dismissible 3-Step Quick-Start Checklist ───────────── */ }
			{ showQuickStart && (
				<Card className="aime-quickstart-card">
					<div style={ { padding: '18px 20px' } }>
						<div style={ { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', marginBottom: '12px' } }>
							<div>
								<h2 style={ { margin: 0, fontSize: '15.5px', fontWeight: 700, color: '#0f172a' } }>
									{ __( 'Quick-Start Checklist', 'ai-marketing-expert' ) }
								</h2>
								<p style={ { margin: '2px 0 0', fontSize: '13px', color: '#475569' } }>
									{ __( 'Complete these 3 quick steps to start generating content, chats, and campaigns.', 'ai-marketing-expert' ) }
								</p>
							</div>
							<button
								type="button"
								onClick={ dismissChecklist }
								aria-label={ __( 'Dismiss quick-start checklist', 'ai-marketing-expert' ) }
								style={ {
									background: 'transparent',
									border: 'none',
									color: '#64748b',
									fontSize: '12.5px',
									cursor: 'pointer',
									padding: '4px 8px',
								} }
							>
								{ __( 'Dismiss', 'ai-marketing-expert' ) } ×
							</button>
						</div>

						<div style={ { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '12px' } }>
							<div style={ { padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: ! showAiProviderConnect ? '#f0fdf4' : '#ffffff' } }>
								<div style={ { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' } }>
									<span style={ { fontWeight: 700, color: ! showAiProviderConnect ? '#15803d' : '#4338ca' } }>
										{ ! showAiProviderConnect ? '✓' : '1.' }
									</span>
									<strong style={ { fontSize: '13.5px', color: '#0f172a' } }>
										{ __( 'Start Free with Google Gemini', 'ai-marketing-expert' ) }
									</strong>
								</div>
								<p style={ { margin: '0 0 10px', fontSize: '12.5px', color: '#475569', lineHeight: 1.45 } }>
									{ ! showAiProviderConnect
										? __( 'AI provider connected and ready.', 'ai-marketing-expert' )
										: __( 'Grab a free Google AI Studio key or connect OpenAI / Anthropic / OpenRouter.', 'ai-marketing-expert' ) }
								</p>
								{ showAiProviderConnect && (
									<div style={ { display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' } }>
										<a href={ menuUrl( 'ai-providers' ) }>
											<Button variant="primary" size="small">{ __( 'Connect AI Provider', 'ai-marketing-expert' ) }</Button>
										</a>
										<a
											href="https://aistudio.google.com/apikey"
											target="_blank"
											rel="noopener noreferrer"
											style={ { fontSize: '12px', color: '#4338ca', textDecoration: 'none', fontWeight: 600 } }
										>
											{ __( 'Get Free Gemini Key →', 'ai-marketing-expert' ) }
										</a>
									</div>
								) }
							</div>

							<div style={ { padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: ! showSmtpConnect ? '#f0fdf4' : '#ffffff' } }>
								<div style={ { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' } }>
									<span style={ { fontWeight: 700, color: ! showSmtpConnect ? '#15803d' : '#4338ca' } }>
										{ ! showSmtpConnect ? '✓' : '2.' }
									</span>
									<strong style={ { fontSize: '13.5px', color: '#0f172a' } }>
										{ __( 'Connect SMTP for Emails', 'ai-marketing-expert' ) }
									</strong>
								</div>
								<p style={ { margin: '0 0 10px', fontSize: '12.5px', color: '#475569', lineHeight: 1.45 } }>
									{ ! showSmtpConnect
										? __( 'SMTP delivery is configured.', 'ai-marketing-expert' )
										: __( 'Add Gmail, Brevo, SendGrid, or custom SMTP so email campaigns land in inboxes.', 'ai-marketing-expert' ) }
								</p>
								{ showSmtpConnect && (
									<a href={ `${ menuUrl( 'email' ) }#smtp` }>
										<Button variant="secondary" size="small">{ __( 'Configure SMTP', 'ai-marketing-expert' ) }</Button>
									</a>
								) }
							</div>

							<div style={ { padding: '12px 14px', borderRadius: '8px', border: '1px solid #e2e8f0', background: hasAnyActivity ? '#f0fdf4' : '#ffffff' } }>
								<div style={ { display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' } }>
									<span style={ { fontWeight: 700, color: hasAnyActivity ? '#15803d' : '#4338ca' } }>
										{ hasAnyActivity ? '✓' : '3.' }
									</span>
									<strong style={ { fontSize: '13.5px', color: '#0f172a' } }>
										{ __( 'Create Your First Asset', 'ai-marketing-expert' ) }
									</strong>
								</div>
								<p style={ { margin: '0 0 10px', fontSize: '12.5px', color: '#475569', lineHeight: 1.45 } }>
									{ hasAnyActivity
										? __( 'Your marketing activity is live.', 'ai-marketing-expert' )
										: __( 'Generate an SEO article, audit a page, or launch a 24/7 AI Chatbot.', 'ai-marketing-expert' ) }
								</p>
								{ ! hasAnyActivity && (
									<div style={ { display: 'flex', gap: '8px', flexWrap: 'wrap' } }>
										<a href={ `${ menuUrl( 'content' ) }#new-article` }>
											<Button variant="secondary" size="small">{ __( 'New Article', 'ai-marketing-expert' ) }</Button>
										</a>
										<a href={ menuUrl( 'chatbot' ) }>
											<Button variant="secondary" size="small">{ __( 'Launch Chatbot', 'ai-marketing-expert' ) }</Button>
										</a>
									</div>
								) }
							</div>
						</div>
					</div>
				</Card>
			) }

			{ /* ── Row 1: 4 Executive KPI Cards ────────────────────────── */ }
			<section className="aime-kpi-strip" aria-label={ __( 'Key performance metrics', 'ai-marketing-expert' ) }>
				{ kpiCards.map( ( kpi ) => (
					<a key={ kpi.key } href={ kpi.href } className="aime-exec-kpi">
						<div className="aime-exec-kpi__head">
							<span className="aime-exec-kpi__label">{ kpi.label }</span>
							<GrowthPill metric={ kpi.metric } hideWhenZeroValue currentDisplayValue={ kpi.rawVal } />
						</div>
						<div className="aime-exec-kpi__body">
							<div className="aime-exec-kpi__nums">
								<span className="aime-exec-kpi__value">{ kpi.value }</span>
								<span className="aime-exec-kpi__sub">{ kpi.sub }</span>
							</div>
							<MicroSparkline values={ kpi.spark } color={ kpi.color } id={ kpi.key } />
						</div>
					</a>
				) ) }
			</section>

			{ /* ── Row 2: 65/35 Main Split (Activity + Needs Attention) ── */ }
			<section className="aime-main-split">
				<Card
					className="aime-activity-card"
					title={ __( 'Marketing Activity', 'ai-marketing-expert' ) }
					actions={
						<div className="aime-series-pills" role="group" aria-label={ __( 'Filter activity by module', 'ai-marketing-expert' ) }>
							{ SERIES.map( ( key ) => {
								const isSelected = activeSeries === key;
								const isDimmed = activeSeries !== null && ! isSelected;
								return (
									<button
										key={ key }
										type="button"
										className={ `aime-series-pill${ isSelected ? ' is-active' : '' }${ isDimmed ? ' is-dimmed' : '' }` }
										aria-pressed={ isSelected }
										onClick={ () => setActiveSeries( isSelected ? null : key ) }
									>
										<span className="aime-series-pill__dot" style={ { backgroundColor: ROOM[ key ] } } />
										{ seriesLabels[ key ] }
									</button>
								);
							} ) }
							{ hasHighSpike && (
								<button
									type="button"
									className={ `aime-series-pill aime-series-pill--scale${ balancedScale ? ' is-balanced' : '' }` }
									aria-pressed={ balancedScale }
									title={ __( 'Balanced scale keeps smaller daily values visible alongside large spikes', 'ai-marketing-expert' ) }
									onClick={ () => setBalancedScale( ( prev ) => ! prev ) }
								>
									{ balancedScale
										? __( 'Scale: Balanced', 'ai-marketing-expert' )
										: __( 'Scale: Linear', 'ai-marketing-expert' ) }
								</button>
							) }
						</div>
					}
				>
					<div className={ `aime-insight-body${ trendsLoading ? ' is-loading' : '' }` }>
						{ activityTrends.length > 0 ? (
							<ActivityChart
								data={ activityTrends }
								labels={ seriesLabels }
								activeSeries={ activeSeries }
								useSqrtScale={ useSqrtScale }
							/>
						) : trendsFailed ? (
							<EmptyState
								title={ __( 'Could not load activity.', 'ai-marketing-expert' ) }
								description={ __( 'Pick a range above to retry. Your data is safe.', 'ai-marketing-expert' ) }
							/>
						) : trendsLoading ? (
							<div className="aime-insight-placeholder" aria-hidden="true" />
						) : (
							<EmptyState
								title={ __( 'No activity yet in this window.', 'ai-marketing-expert' ) }
								description={ __( 'Publish an article, send a campaign, run an SEO audit, or chat with a bot to populate this timeline.', 'ai-marketing-expert' ) }
								actionLabel={ needsFirstSetup ? __( 'Connect AI Provider', 'ai-marketing-expert' ) : '' }
								actionHref={ needsFirstSetup ? menuUrl( 'ai-providers' ) : '' }
							/>
						) }
					</div>
				</Card>

				<Card
					className="aime-attention-panel"
					title={ __( 'Needs Attention', 'ai-marketing-expert' ) }
					actions={
						<span className={ `aime-attention-status${ needsAttention.length > 0 ? ' has-items' : '' }` }>
							{ needsAttention.length > 0
								? __( 'Action required', 'ai-marketing-expert' )
								: __( 'All clear', 'ai-marketing-expert' ) }
						</span>
					}
				>
					<div className="aime-attention-panel__content">
						{ needsAttention.length > 0 ? (
							<ul className="aime-attention-rows">
								{ needsAttention.slice( 0, 5 ).map( ( item ) => (
									<li key={ item.id } className={ `aime-attention-row aime-attention-row--${ item.severity || 'info' }` }>
										<span className="aime-attention-row__dot" aria-hidden="true" />
										<div className="aime-attention-row__text">
											<span className="aime-attention-row__title">{ item.title }</span>
										</div>
										<a
											href={ `${ menuUrl( item.page ) }${ item.hash || '' }` }
											className="aime-attention-row__link"
										>
											{ item.action_label || __( 'Review', 'ai-marketing-expert' ) } →
										</a>
									</li>
								) ) }
							</ul>
						) : (
							<div className="aime-attention-empty">
								<span className="aime-attention-empty__icon" aria-hidden="true">✓</span>
								<div>
									<strong>{ __( 'Everything looks healthy.', 'ai-marketing-expert' ) }</strong>
									<p>{ __( 'No failed posts, delivery issues, or low-SEO alerts.', 'ai-marketing-expert' ) }</p>
								</div>
							</div>
						) }
					</div>

					<div className="aime-ai-usage-strip">
						<div className="aime-ai-usage-strip__head">
							<strong>{ __( 'AI Usage (30d)', 'ai-marketing-expert' ) }</strong>
							<a href={ menuUrl( 'ai-providers' ) } className="aime-ai-usage-strip__link">
								{ __( 'Providers →', 'ai-marketing-expert' ) }
							</a>
						</div>
						{ aiCalls > 0 ? (
							<table className="aime-ai-usage-table" aria-label={ __( 'AI usage summary for the last 30 days', 'ai-marketing-expert' ) }>
								<thead>
									<tr>
										<th scope="col">{ __( 'Tokens', 'ai-marketing-expert' ) }</th>
										<th scope="col">{ __( 'Calls', 'ai-marketing-expert' ) }</th>
										<th scope="col">{ __( 'Success', 'ai-marketing-expert' ) }</th>
										<th scope="col">{ __( 'Est. Cost', 'ai-marketing-expert' ) }</th>
									</tr>
								</thead>
								<tbody>
									<tr>
										<td>{ formatCompactTokens( aiUsage.total_tokens ) }</td>
										<td>{ aiCalls.toLocaleString() }</td>
										<td>{ `${ aiSuccessRate }%` }</td>
										<td>{ formatUsd( aiUsage.estimated_cost, aiUsage.cost_is_partial ) }</td>
									</tr>
								</tbody>
							</table>
						) : (
							<div className="aime-ai-usage-strip__empty">
								{ __( 'No AI calls recorded in the last 30 days.', 'ai-marketing-expert' ) }
							</div>
						) }
						{ aiUsage.top_model && (
							<div className="aime-ai-usage-strip__meta">
								<span className="aime-ai-usage-strip__model">
									<span className="aime-ai-usage-strip__model-label">{ __( 'Top model:', 'ai-marketing-expert' ) }</span>
									<code>{ aiUsage.top_model }</code>
									{ aiUsage.top_provider && ` · ${ formatProviderName( aiUsage.top_provider ) }` }
								</span>
							</div>
						) }
					</div>
				</Card>
			</section>

			{ /* ── Row 3: Responsive Module Directory Cards ────────────── */ }
			<section className="aime-module-dir" aria-label={ __( 'Modules', 'ai-marketing-expert' ) }>
				{ moduleDirectory.map( ( mod ) => (
					<a key={ mod.key } href={ mod.href } className="aime-dir-card">
						<span className="aime-dir-card__accent" style={ { backgroundColor: mod.color } } aria-hidden="true" />
						<h2 className="aime-dir-card__title" style={ { display: 'flex', alignItems: 'center', gap: '8px' } }>
							<span>{ mod.title }</span>
							{ mod.badge && (
								<span
									style={ {
										fontSize: '10px',
										fontWeight: 700,
										letterSpacing: '0.04em',
										textTransform: 'uppercase',
										padding: '2px 7px',
										borderRadius: '4px',
										background: '#eef2ff',
										color: '#4338ca',
									} }
								>
									{ mod.badge }
								</span>
							) }
						</h2>
						<p className="aime-dir-card__summary">{ mod.summary }</p>
						<span className="aime-dir-card__cta">{ __( 'Open →', 'ai-marketing-expert' ) }</span>
					</a>
				) ) }
			</section>
		</div>
	);
};

export default OverviewPage;

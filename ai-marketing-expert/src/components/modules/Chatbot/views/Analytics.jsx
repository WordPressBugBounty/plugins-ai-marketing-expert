/**
 * Chatbot Analytics — modern Recharts + ArcGauge dashboard for AI Chatbot.
 */

import { useState, useEffect, useCallback } from '@wordpress/element';
import { __, sprintf } from '@wordpress/i18n';
import { Button, SelectControl } from '@aime/wp-components';
import {
	ResponsiveContainer,
	AreaChart, Area,
	BarChart, Bar,
	XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import useApi from '../../../../hooks/useApi';
import Card from '../../../common/Card';
import ArcGauge from '../../../common/ArcGauge';
import Loader from '../../../common/Loader';
import Notice from '../../../common/Notice';
import EmptyState from '../../../common/EmptyState';

const RANGES = [ 7, 14, 30, 90 ];
const ROOM_COLOR = '#7C3AED';
const MSG_COLOR  = '#4338CA';
const GRID_COLOR = '#ece9f7';
const TICK_COLOR = '#5b5670';

const ChatbotAnalytics = ( { onNavigate } ) => {
	const { get, loading, error, clearError } = useApi();
	const [ stats, setStats ] = useState( null );
	const [ trends, setTrends ] = useState( [] );
	const [ bots, setBots ] = useState( [] );
	const [ recentConvs, setRecentConvs ] = useState( [] );
	const [ days, setDays ] = useState( 30 );
	const [ selectedBot, setSelectedBot ] = useState( '' );
	const [ dailyPage, setDailyPage ] = useState( 1 );
	const DAILY_PER_PAGE = 10;

	const fetchData = useCallback( async () => {
		try {
			const analyticsParams = { days, ...( selectedBot ? { bot_id: selectedBot } : {} ) };
			const [ s, t, b, c ] = await Promise.all( [
				get( '/chatbot/analytics/overview', analyticsParams ),
				get( '/chatbot/analytics/conversations', analyticsParams ),
				get( '/chatbot/bots' ),
				get( '/chatbot/conversations', { per_page: 8 } ),
			] );
			setStats( s );
			setTrends( Array.isArray( t ) ? t : [] );
			setBots( Array.isArray( b ) ? b : ( b.items || [] ) );
			setRecentConvs( c.items || [] );
		} catch ( e ) {
			// handled by useApi
		}
	}, [ get, days, selectedBot ] );

	useEffect( () => {
		fetchData();
		setDailyPage( 1 );
	}, [ fetchData ] );

	if ( loading && ! stats ) {
		return <Loader variant="dashboard" text={ __( 'Loading analytics…', 'ai-marketing-expert' ) } />;
	}

	const totalConvs   = Number( stats?.total_conversations || 0 );
	const totalMsgs    = Number( stats?.total_messages || 0 );
	const uniqueVis    = Number( stats?.unique_visitors || 0 );
	const activeNow    = Number( stats?.active_conversations || 0 );
	const leadsCap     = Number( stats?.leads_captured || 0 );
	const takeovers    = Number( stats?.human_takeovers || 0 );
	const closedConvs  = Number( stats?.closed_conversations || 0 );

	const leadCaptureRate = totalConvs > 0 ? Math.min( 100, Math.round( ( leadsCap / totalConvs ) * 100 ) ) : 0;
	const aiResolutionRate = totalConvs > 0
		? Math.max( 0, Math.min( 100, Math.round( ( ( totalConvs - takeovers ) / totalConvs ) * 100 ) ) )
		: 0;
	const avgMsgsPerChat = totalConvs > 0 ? ( totalMsgs / totalConvs ).toFixed( 1 ) : '0';

	const botOptions = [
		{ label: __( 'All Chatbots', 'ai-marketing-expert' ), value: '' },
		...bots.map( ( b ) => ( { label: b.name, value: String( b.id ) } ) ),
	];

	const chartTrends = trends.map( ( row ) => ( {
		...row,
		label: row.date ? row.date.slice( 5 ) : '',
		conversations: Number( row.total_conversations || 0 ),
		messages: Number( row.total_messages || 0 ),
		leads: Number( row.leads_captured || 0 ),
	} ) );

	const botChartData = bots.slice( 0, 6 ).map( ( b ) => ( {
		name: b.name.length > 18 ? `${ b.name.slice( 0, 17 ) }…` : b.name,
		conversations: Number( b.conversation_count || 0 ),
	} ) );

	const reversedTrends = [ ...trends ].reverse();
	const totalDailyPages = Math.max( 1, Math.ceil( reversedTrends.length / DAILY_PER_PAGE ) );
	const pagedTrends = reversedTrends.slice(
		( dailyPage - 1 ) * DAILY_PER_PAGE,
		dailyPage * DAILY_PER_PAGE
	);

	return (
		<div className="aime-chatbot-analytics">
			{ error && <Notice type="error" message={ error } dismissible onDismiss={ clearError } /> }

			{ /* Header */ }
			<div className="aime-page-header">
				<h2>{ __( 'AI Chatbot', 'ai-marketing-expert' ) }</h2>
				<div className="aime-page-header-actions" style={ { display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 } }>
					<div style={ { minWidth: 165 } }>
						<SelectControl
							value={ selectedBot }
							options={ botOptions }
							onChange={ setSelectedBot }
							__nextHasNoMarginBottom
						/>
					</div>
					<div className="aime-range-toggle" role="group" aria-label={ __( 'Analytics date range', 'ai-marketing-expert' ) }>
						{ RANGES.map( ( d ) => (
							<button
								key={ d }
								type="button"
								className={ `aime-range-toggle__btn${ days === d ? ' is-active' : '' }` }
								aria-pressed={ days === d }
								onClick={ () => setDays( d ) }
							>
								{ sprintf(
									/* translators: %d: number of days. */
									__( '%dd', 'ai-marketing-expert' ),
									d
								) }
							</button>
						) ) }
					</div>
					<Button variant="primary" onClick={ () => onNavigate( 'new-bot' ) }>
						{ __( '+ New Chatbot', 'ai-marketing-expert' ) }
					</Button>
				</div>
			</div>

			{ /* Top Band: 3 Modern Gauges matching Content/Social/Email */ }
			<div className="aime-overview-band">
				<Card className="aime-band-card aime-band-card--lead">
					<span className="aime-band-card__label" style={ { color: ROOM_COLOR } }>{ __( 'Lead Capture', 'ai-marketing-expert' ) }</span>
					<ArcGauge value={ leadCaptureRate } color={ ROOM_COLOR } size={ 172 } stroke={ 12 }>
						<span className="aime-arc__value-text">{ `${ leadCaptureRate }%` }</span>
						<span className="aime-arc__caption">{ __( 'Capture rate', 'ai-marketing-expert' ) }</span>
					</ArcGauge>
					<div className="aime-band-chips">
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Conversations', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ totalConvs.toLocaleString() }</span>
						</div>
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Leads Captured', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ leadsCap.toLocaleString() }</span>
						</div>
					</div>
				</Card>

				<Card className="aime-band-card">
					<span className="aime-band-card__label">{ __( 'AI Resolution', 'ai-marketing-expert' ) }</span>
					<ArcGauge value={ aiResolutionRate } color="#059669">
						<span className="aime-arc__value-text">{ `${ aiResolutionRate }%` }</span>
						<span className="aime-arc__caption">{ __( 'Handled by AI', 'ai-marketing-expert' ) }</span>
					</ArcGauge>
					<div className="aime-band-chips">
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Human Takeovers', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ takeovers.toLocaleString() }</span>
						</div>
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Closed Chats', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ closedConvs.toLocaleString() }</span>
						</div>
					</div>
				</Card>

				<Card className="aime-band-card">
					<span className="aime-band-card__label">{ __( 'Engagement', 'ai-marketing-expert' ) }</span>
					<div className="aime-chatbot-stat-hero">
						<span className="aime-chatbot-stat-hero__val">{ totalMsgs.toLocaleString() }</span>
						<span className="aime-chatbot-stat-hero__lbl">
							{ sprintf(
								/* translators: %s: average messages per conversation. */
								__( 'Messages (%s avg / chat)', 'ai-marketing-expert' ),
								avgMsgsPerChat
							) }
						</span>
					</div>
					<div className="aime-band-chips">
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Unique Visitors', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ uniqueVis.toLocaleString() }</span>
						</div>
						<div className="aime-band-chip">
							<span className="aime-band-chip__label">{ __( 'Active Now', 'ai-marketing-expert' ) }</span>
							<span className="aime-band-chip__value">{ activeNow.toLocaleString() }</span>
						</div>
					</div>
				</Card>
			</div>

			{ /* Charts Row */ }
			<div className="aime-form-grid aime-form-grid-2" style={ { marginBottom: 20 } }>
				<Card title={ __( 'Conversations & Messages Over Time', 'ai-marketing-expert' ) }>
					{ chartTrends.length > 0 ? (
						<ResponsiveContainer width="100%" height={ 240 }>
							<AreaChart data={ chartTrends } margin={ { top: 10, right: 8, left: -16, bottom: 0 } }>
								<defs>
									<linearGradient id="aime-chat-conv-grad" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor={ ROOM_COLOR } stopOpacity={ 0.35 } />
										<stop offset="100%" stopColor={ ROOM_COLOR } stopOpacity={ 0.02 } />
									</linearGradient>
									<linearGradient id="aime-chat-msg-grad" x1="0" y1="0" x2="0" y2="1">
										<stop offset="0%" stopColor={ MSG_COLOR } stopOpacity={ 0.25 } />
										<stop offset="100%" stopColor={ MSG_COLOR } stopOpacity={ 0.02 } />
									</linearGradient>
								</defs>
								<CartesianGrid vertical={ false } stroke={ GRID_COLOR } strokeDasharray="3 3" />
								<XAxis dataKey="label" tickLine={ false } axisLine={ false } tick={ { fontSize: 11, fill: TICK_COLOR } } minTickGap={ 20 } />
								<YAxis allowDecimals={ false } tickLine={ false } axisLine={ false } tick={ { fontSize: 11, fill: TICK_COLOR } } width={ 38 } />
								<Tooltip />
								<Area type="monotone" dataKey="messages" name={ __( 'Messages', 'ai-marketing-expert' ) } stroke={ MSG_COLOR } strokeWidth={ 1.75 } fill="url(#aime-chat-msg-grad)" />
								<Area type="monotone" dataKey="conversations" name={ __( 'Conversations', 'ai-marketing-expert' ) } stroke={ ROOM_COLOR } strokeWidth={ 2 } fill="url(#aime-chat-conv-grad)" />
							</AreaChart>
						</ResponsiveContainer>
					) : (
						<EmptyState
							title={ __( 'No chat activity in this range.', 'ai-marketing-expert' ) }
							description={ __( 'Once visitors chat with your bot, daily conversations and messages chart here.', 'ai-marketing-expert' ) }
						/>
					) }
				</Card>

				<Card
					title={ __( 'Bot Performance', 'ai-marketing-expert' ) }
					actions={
						<Button variant="link" onClick={ () => onNavigate( 'bots' ) }>
							{ __( 'Manage Bots →', 'ai-marketing-expert' ) }
						</Button>
					}
				>
					{ botChartData.length > 0 ? (
						<ResponsiveContainer width="100%" height={ 240 }>
							<BarChart data={ botChartData } margin={ { top: 10, right: 10, left: -16, bottom: 0 } }>
								<CartesianGrid vertical={ false } stroke={ GRID_COLOR } strokeDasharray="3 3" />
								<XAxis dataKey="name" tickLine={ false } axisLine={ false } tick={ { fontSize: 11, fill: TICK_COLOR } } />
								<YAxis allowDecimals={ false } tickLine={ false } axisLine={ false } tick={ { fontSize: 11, fill: TICK_COLOR } } width={ 38 } />
								<Tooltip />
								<Bar dataKey="conversations" name={ __( 'Conversations', 'ai-marketing-expert' ) } fill={ ROOM_COLOR } radius={ [ 6, 6, 0, 0 ] } maxBarSize={ 42 } />
							</BarChart>
						</ResponsiveContainer>
					) : (
						<EmptyState
							title={ __( 'No chatbots created yet.', 'ai-marketing-expert' ) }
							description={ __( 'Create your first AI chatbot to compare performance across bots.', 'ai-marketing-expert' ) }
						/>
					) }
				</Card>
			</div>

			{ /* Recent Conversations */ }
			<Card
				title={ __( 'Recent Conversations', 'ai-marketing-expert' ) }
				actions={
					<Button variant="link" onClick={ () => onNavigate( 'conversations' ) }>
						{ __( 'View All →', 'ai-marketing-expert' ) }
					</Button>
				}
			>
				{ recentConvs.length > 0 ? (
					<div className="aime-table-wrap">
						<table className="aime-table">
							<thead>
								<tr>
									<th>{ __( 'Visitor', 'ai-marketing-expert' ) }</th>
									<th>{ __( 'Bot', 'ai-marketing-expert' ) }</th>
									<th>{ __( 'Status', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Messages', 'ai-marketing-expert' ) }</th>
									<th>{ __( 'Started', 'ai-marketing-expert' ) }</th>
								</tr>
							</thead>
							<tbody>
								{ recentConvs.map( ( c ) => (
									<tr
										key={ c.id }
										onClick={ () => onNavigate( 'conversation', { id: c.id } ) }
										style={ { cursor: 'pointer' } }
									>
										<td>
											<strong>{ c.visitor_name || __( 'Anonymous', 'ai-marketing-expert' ) }</strong>
											{ c.visitor_email && <div style={ { fontSize: 12, color: '#64748b' } }>{ c.visitor_email }</div> }
										</td>
										<td>{ c.bot_name || `#${ c.bot_id }` }</td>
										<td>
											<span className={ `aime-badge aime-badge-${ c.status === 'active' ? 'success' : c.status === 'human_takeover' ? 'warning' : 'neutral' }` }>
												{ c.status === 'human_takeover' ? __( 'Human Takeover', 'ai-marketing-expert' ) : c.status }
											</span>
										</td>
										<td className="aime-num">{ c.message_count || 0 }</td>
										<td>{ c.created_at }</td>
									</tr>
								) ) }
							</tbody>
						</table>
					</div>
				) : (
					<EmptyState
						title={ __( 'No conversations yet.', 'ai-marketing-expert' ) }
						description={ __( 'Create and activate a chatbot to start capturing conversations and leads.', 'ai-marketing-expert' ) }
					/>
				) }
			</Card>

			{ /* Daily Breakdown Table */ }
			{ reversedTrends.length > 0 && (
				<Card title={ `${ __( 'Daily Breakdown', 'ai-marketing-expert' ) } (${ reversedTrends.length })` }>
					<div className="aime-table-wrap">
						<table className="aime-table">
							<thead>
								<tr>
									<th>{ __( 'Date', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Conversations', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Messages', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Leads', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Takeovers', 'ai-marketing-expert' ) }</th>
									<th className="aime-num">{ __( 'Unique Visitors', 'ai-marketing-expert' ) }</th>
								</tr>
							</thead>
							<tbody>
								{ pagedTrends.map( ( row ) => (
									<tr key={ row.date }>
										<td><strong>{ row.date }</strong></td>
										<td className="aime-num">{ row.total_conversations }</td>
										<td className="aime-num">{ row.total_messages }</td>
										<td className="aime-num">{ row.leads_captured }</td>
										<td className="aime-num">{ row.human_takeovers }</td>
										<td className="aime-num">{ row.unique_visitors }</td>
									</tr>
								) ) }
							</tbody>
						</table>
					</div>
					{ totalDailyPages > 1 && (
						<div className="aime-table-pagination">
							<Button variant="secondary" disabled={ dailyPage <= 1 } onClick={ () => setDailyPage( ( p ) => p - 1 ) }>
								{ __( '← Previous', 'ai-marketing-expert' ) }
							</Button>
							<span>{ __( 'Page', 'ai-marketing-expert' ) } { dailyPage } / { totalDailyPages }</span>
							<Button variant="secondary" disabled={ dailyPage >= totalDailyPages } onClick={ () => setDailyPage( ( p ) => p + 1 ) }>
								{ __( 'Next →', 'ai-marketing-expert' ) }
							</Button>
						</div>
					) }
				</Card>
			) }
		</div>
	);
};

export default ChatbotAnalytics;

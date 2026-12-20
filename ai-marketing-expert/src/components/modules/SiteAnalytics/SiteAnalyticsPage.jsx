/**
 * SiteAnalyticsPage — Privacy-first Visitor & Traffic Analytics (Free Core + Pro ExtensionSlots).
 */

import { useState, useEffect, useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, ToggleControl, SelectControl, Spinner } from '@aime/wp-components';
import { chartBar, seen, calendar, cog } from '@wordpress/icons';
import {
	ResponsiveContainer,
	AreaChart, Area,
	XAxis, YAxis, Tooltip, CartesianGrid,
} from 'recharts';
import AppLayout from '../../Layout/AppLayout';
import InternalSidebar from '../../Layout/InternalSidebar';
import Card from '../../common/Card';
import Loader from '../../common/Loader';
import Notice from '../../common/Notice';
import ExtensionSlot from '../../common/ExtensionSlot';
import AnalyticsProPromo from './AnalyticsProPromo';
import useApi from '../../../hooks/useApi';
import { toast } from '../../common/Toast';

const ALL_PERIODS = [
	{ key: 'live', label: __( 'Live', 'ai-marketing-expert' ), proSlot: 'analytics.page.live' },
	{ key: 'today', label: __( 'Today', 'ai-marketing-expert' ) },
	{ key: 'yesterday', label: __( 'Yesterday', 'ai-marketing-expert' ), proSlot: 'analytics.page.yesterday' },
	{ key: '3days', label: __( '3 Days', 'ai-marketing-expert' ) },
	{ key: '7days', label: __( '7 Days', 'ai-marketing-expert' ) },
	{ key: '30days', label: __( '30 Days', 'ai-marketing-expert' ) },
];

const formatDuration = ( sec ) => {
	const s = Math.max( 0, Number( sec || 0 ) );
	if ( s < 60 ) return `${ s }s`;
	const m = Math.floor( s / 60 );
	const r = s % 60;
	return `${ m }m ${ r }s`;
};

const AnalyticsSettingsView = () => {
	const { get, post } = useApi();
	const [ settings, setSettings ] = useState( null );
	const [ saving, setSaving ] = useState( false );

	useEffect( () => {
		get( '/analytics/settings' )
			.then( ( res ) => setSettings( res ) )
			.catch( () => {} );
	}, [ get ] );

	const handleSave = async () => {
		setSaving( true );
		try {
			const res = await post( '/analytics/settings', settings );
			if ( res?.settings ) setSettings( res.settings );
			toast( __( 'Site Analytics settings saved.', 'ai-marketing-expert' ), 'success' );
		} catch ( err ) {
			toast( err?.message || __( 'Could not save settings.', 'ai-marketing-expert' ), 'error' );
		} finally {
			setSaving( false );
		}
	};

	if ( ! settings ) {
		return <Loader variant="form" text={ __( 'Loading settings...', 'ai-marketing-expert' ) } />;
	}

	return (
		<div style={ { maxWidth: 640 } }>
			<h2 style={ { marginTop: 0 } }>{ __( 'Site Analytics Settings', 'ai-marketing-expert' ) }</h2>
			<Card title={ __( 'Tracking & Privacy', 'ai-marketing-expert' ) }>
				<div style={ { display: 'flex', flexDirection: 'column', gap: 16 } }>
					<ToggleControl
						label={ __( 'Ignore Administrator Visits', 'ai-marketing-expert' ) }
						help={ __( 'Exclude logged-in site administrators from visitor counts.', 'ai-marketing-expert' ) }
						checked={ !! settings.ignore_admins }
						onChange={ ( v ) => setSettings( ( prev ) => ( { ...prev, ignore_admins: v } ) ) }
					/>
					<ToggleControl
						label={ __( 'Show WordPress Dashboard Widget', 'ai-marketing-expert' ) }
						help={ __( 'Display a quick Today\'s Traffic summary widget on the main WordPress Dashboard.', 'ai-marketing-expert' ) }
						checked={ !! settings.enable_dashboard_widget }
						onChange={ ( v ) => setSettings( ( prev ) => ( { ...prev, enable_dashboard_widget: v } ) ) }
					/>
					<SelectControl
						label={ __( 'Data Retention Period', 'ai-marketing-expert' ) }
						help={ __( 'Raw pageview records older than this window are automatically cleaned up daily.', 'ai-marketing-expert' ) }
						value={ String( settings.retention_days ?? 90 ) }
						options={ [
							{ label: __( '30 days', 'ai-marketing-expert' ), value: '30' },
							{ label: __( '60 days', 'ai-marketing-expert' ), value: '60' },
							{ label: __( '90 days (Recommended)', 'ai-marketing-expert' ), value: '90' },
							{ label: __( '180 days', 'ai-marketing-expert' ), value: '180' },
							{ label: __( '365 days', 'ai-marketing-expert' ), value: '365' },
						] }
						onChange={ ( v ) => setSettings( ( prev ) => ( { ...prev, retention_days: parseInt( v, 10 ) || 90 } ) ) }
						__nextHasNoMarginBottom
					/>
					<div>
						<Button variant="primary" onClick={ handleSave } isBusy={ saving } disabled={ saving }>
							{ saving
								? <><Spinner style={ { marginRight: 4 } } />{ __( 'Saving...', 'ai-marketing-expert' ) }</>
								: __( 'Save Settings', 'ai-marketing-expert' ) }
						</Button>
					</div>
				</div>
			</Card>
		</div>
	);
};

const OverviewView = ( { initialPeriod = 'today' } ) => {
	const { get, error, clearError } = useApi();
	const [ period, setPeriod ] = useState( initialPeriod );
	const [ data, setData ] = useState( null );
	const [ loading, setLoading ] = useState( true );
	const [ , setExtTick ] = useState( 0 );

	useEffect( () => {
		const onExt = () => setExtTick( ( t ) => t + 1 );
		window.addEventListener( 'aime:extensions-updated', onExt );
		return () => window.removeEventListener( 'aime:extensions-updated', onExt );
	}, [] );

	const fetchOverview = useCallback( async ( p ) => {
		if ( p === 'live' || p === 'yesterday' ) {
			setLoading( false );
			return;
		}
		setLoading( true );
		try {
			const res = await get( '/analytics/overview', { period: p } );
			setData( res );
		} catch ( e ) {
			// handled by useApi
		} finally {
			setLoading( false );
		}
	}, [ get ] );

	useEffect( () => {
		fetchOverview( period );
	}, [ fetchOverview, period ] );

	const summary   = data?.summary || {};
	const chart     = Array.isArray( data?.chart ) ? data.chart : [];
	const topPages  = Array.isArray( data?.top_pages ) ? data.top_pages : [];
	const referrers = Array.isArray( data?.referrers ) ? data.referrers : [];
	const countries = Array.isArray( data?.countries ) ? data.countries : [];

	return (
		<div className="aime-site-analytics-overview">
			{ error && <Notice type="error" message={ error } dismissible onDismiss={ clearError } /> }

			<div className="aime-page-header" style={ { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap', marginBottom: 16 } }>
				<div>
					<h2 style={ { margin: 0 } }>{ __( 'Site Analytics', 'ai-marketing-expert' ) }</h2>
					<p style={ { margin: '4px 0 0', fontSize: 13, color: '#64748b' } }>
						{ __( 'Cookieless, privacy-first visitor insights — zero Google Analytics setup required.', 'ai-marketing-expert' ) }
					</p>
				</div>
				<div className="aime-range-toggle" role="group" aria-label={ __( 'Time period', 'ai-marketing-expert' ) }>
					{ ALL_PERIODS.map( ( p ) => {
						const showProTag = Boolean( p.proSlot && ! window.aimeSDK?.getSlot?.( p.proSlot ) );
						const isActive = period === p.key;
						return (
							<button
								key={ p.key }
								type="button"
								className={ `aime-range-toggle__btn${ isActive ? ' is-active' : '' }` }
								aria-pressed={ isActive }
								onClick={ () => setPeriod( p.key ) }
								style={ { display: 'inline-flex', alignItems: 'center', gap: 5 } }
							>
								{ p.key === 'live' && ! showProTag && (
									<span style={ { width: 7, height: 7, borderRadius: '50%', background: '#22c55e', display: 'inline-block' } } />
								) }
								<span>{ p.label }</span>
								{ showProTag && (
									<span
										style={ {
											fontSize: 9,
											fontWeight: 700,
											padding: '1px 5px',
											borderRadius: 4,
											background: isActive ? 'rgba(255,255,255,0.22)' : '#e0e7ff',
											color: isActive ? '#ffffff' : '#2563EB',
											letterSpacing: '0.03em',
										} }
									>
										PRO
									</span>
								) }
							</button>
						);
					} ) }
				</div>
			</div>

			{ period === 'live' ? (
				<ExtensionSlot name="analytics.page.live" fallback={ <AnalyticsProPromo feature="live" /> } />
			) : period === 'yesterday' ? (
				<ExtensionSlot name="analytics.page.yesterday" fallback={ <AnalyticsProPromo feature="yesterday" /> } />
			) : loading && ! data ? (
				<Loader variant="dashboard" text={ __( 'Loading traffic analytics...', 'ai-marketing-expert' ) } />
			) : (
				<>
					{ /* 4 KPI Cards */ }
					<div style={ { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 14, marginBottom: 18 } }>
						<Card>
							<div style={ { padding: '16px 18px' } }>
								<div style={ { fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' } }>{ __( 'Unique Visitors', 'ai-marketing-expert' ) }</div>
								<div style={ { fontSize: 28, fontWeight: 700, color: '#0f172a', marginTop: 4 } }>{ Number( summary.visitors || 0 ).toLocaleString() }</div>
							</div>
						</Card>
						<Card>
							<div style={ { padding: '16px 18px' } }>
								<div style={ { fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' } }>{ __( 'Pageviews', 'ai-marketing-expert' ) }</div>
								<div style={ { fontSize: 28, fontWeight: 700, color: '#0f172a', marginTop: 4 } }>{ Number( summary.pageviews || 0 ).toLocaleString() }</div>
							</div>
						</Card>
						<Card>
							<div style={ { padding: '16px 18px' } }>
								<div style={ { fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' } }>{ __( 'Avg Time on Page', 'ai-marketing-expert' ) }</div>
								<div style={ { fontSize: 28, fontWeight: 700, color: '#0f172a', marginTop: 4 } }>{ formatDuration( summary.avg_duration ) }</div>
							</div>
						</Card>
						<Card>
							<div style={ { padding: '16px 18px' } }>
								<div style={ { fontSize: 12, color: '#64748b', fontWeight: 600, textTransform: 'uppercase' } }>{ __( 'Pages / Visit', 'ai-marketing-expert' ) }</div>
								<div style={ { fontSize: 28, fontWeight: 700, color: '#0f172a', marginTop: 4 } }>{ summary.pages_per_visit ?? 0 }</div>
							</div>
						</Card>
					</div>

					{ /* Timeline Chart */ }
					<Card title={ __( 'Traffic Trend', 'ai-marketing-expert' ) }>
						{ chart.length > 0 ? (
							<div style={ { width: '100%', height: 240 } }>
								<ResponsiveContainer width="100%" height={ 240 }>
									<AreaChart data={ chart } margin={ { top: 10, right: 16, left: 0, bottom: 0 } }>
										<defs>
											<linearGradient id="aimeSaViews" x1="0" y1="0" x2="0" y2="1">
												<stop offset="0%" stopColor="#2563EB" stopOpacity={ 0.3 } />
												<stop offset="100%" stopColor="#2563EB" stopOpacity={ 0.02 } />
											</linearGradient>
											<linearGradient id="aimeSaVis" x1="0" y1="0" x2="0" y2="1">
												<stop offset="0%" stopColor="#60A5FA" stopOpacity={ 0.28 } />
												<stop offset="100%" stopColor="#60A5FA" stopOpacity={ 0.02 } />
											</linearGradient>
										</defs>
										<CartesianGrid vertical={ false } stroke="#e2e8f0" strokeDasharray="3 3" />
										<XAxis dataKey="label" tick={ { fontSize: 11, fill: '#64748b' } } axisLine={ false } tickLine={ false } />
										<YAxis allowDecimals={ false } tick={ { fontSize: 11, fill: '#64748b' } } axisLine={ false } tickLine={ false } width={ 38 } />
										<Tooltip />
										<Area type="monotone" dataKey="pageviews" name={ __( 'Pageviews', 'ai-marketing-expert' ) } stroke="#2563EB" strokeWidth={ 2 } fill="url(#aimeSaViews)" />
										<Area type="monotone" dataKey="visitors" name={ __( 'Visitors', 'ai-marketing-expert' ) } stroke="#60A5FA" strokeWidth={ 2 } fill="url(#aimeSaVis)" />
									</AreaChart>
								</ResponsiveContainer>
							</div>
						) : (
							<p className="aime-empty-msg" style={ { margin: '18px 0' } }>
								{ __( 'No traffic recorded for this period yet. Visit your site frontend to start seeing live analytics.', 'ai-marketing-expert' ) }
							</p>
						) }
					</Card>

					{ /* Pro AI Traffic Insights Slot */ }
					<div style={ { marginTop: 16 } }>
						<ExtensionSlot
							name="analytics.overview.ai-insights"
							period={ period }
							summary={ summary }
							fallback={ <AnalyticsProPromo feature="ai-insights" inline /> }
						/>
					</div>

					{ /* Top Pages & Traffic Sources */ }
					<div style={ { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16, marginTop: 16 } }>
						<Card title={ __( 'Top Pages', 'ai-marketing-expert' ) }>
							{ topPages.length > 0 ? (
								<table className="aime-table">
									<thead>
										<tr>
											<th>{ __( 'Page', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Views', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Avg Time', 'ai-marketing-expert' ) }</th>
										</tr>
									</thead>
									<tbody>
										{ topPages.map( ( row, i ) => (
											<tr key={ i }>
												<td style={ { maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' } } title={ row.url }>
													<a href={ row.url } target="_blank" rel="noopener noreferrer" style={ { color: '#0f172a', textDecoration: 'none', fontWeight: 500 } }>
														{ row.title }
													</a>
													<div style={ { fontSize: 11, color: '#64748b' } }>{ row.path }</div>
												</td>
												<td style={ { textAlign: 'right', fontWeight: 600, whiteSpace: 'nowrap' } }>{ row.views.toLocaleString() }</td>
												<td style={ { textAlign: 'right', color: '#64748b', whiteSpace: 'nowrap' } }>{ formatDuration( row.avg_duration ) }</td>
											</tr>
										) ) }
									</tbody>
								</table>
							) : (
								<p className="aime-empty-msg">{ __( 'No pageviews recorded yet.', 'ai-marketing-expert' ) }</p>
							) }
						</Card>

						<Card title={ __( 'Traffic Sources (Referrers)', 'ai-marketing-expert' ) }>
							{ referrers.length > 0 ? (
								<table className="aime-table">
									<thead>
										<tr>
											<th>{ __( 'Source', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Visitors', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Share', 'ai-marketing-expert' ) }</th>
										</tr>
									</thead>
									<tbody>
										{ referrers.map( ( row, i ) => (
											<tr key={ i }>
												<td style={ { fontWeight: 500, color: '#0f172a' } }>{ row.label }</td>
												<td style={ { textAlign: 'right', fontWeight: 600 } }>{ row.visitors.toLocaleString() }</td>
												<td style={ { textAlign: 'right', color: '#64748b' } }>{ row.share }%</td>
											</tr>
										) ) }
									</tbody>
								</table>
							) : (
								<p className="aime-empty-msg">{ __( 'No referrers recorded yet.', 'ai-marketing-expert' ) }</p>
							) }
						</Card>
					</div>

					{ /* Countries (Free) + Cities (Pro Slot) */ }
					<div style={ { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 16, marginTop: 16 } }>
						<Card title={ __( 'Top Countries', 'ai-marketing-expert' ) }>
							{ countries.length > 0 ? (
								<table className="aime-table">
									<thead>
										<tr>
											<th>{ __( 'Country', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Visitors', 'ai-marketing-expert' ) }</th>
											<th style={ { textAlign: 'right' } }>{ __( 'Share', 'ai-marketing-expert' ) }</th>
										</tr>
									</thead>
									<tbody>
										{ countries.map( ( row, i ) => (
											<tr key={ i }>
												<td>
													<span style={ { marginRight: 8 } }>{ row.flag }</span>
													<strong style={ { fontWeight: 500, color: '#0f172a' } }>{ row.name }</strong>
												</td>
												<td style={ { textAlign: 'right', fontWeight: 600 } }>{ row.visitors.toLocaleString() }</td>
												<td style={ { textAlign: 'right', color: '#64748b' } }>{ row.share }%</td>
											</tr>
										) ) }
									</tbody>
								</table>
							) : (
								<p className="aime-empty-msg">{ __( 'No country data recorded yet.', 'ai-marketing-expert' ) }</p>
							) }
						</Card>

						<div>
							<ExtensionSlot
								name="analytics.overview.cities"
								period={ period }
								fallback={ <AnalyticsProPromo feature="cities" inline /> }
							/>
						</div>
					</div>
				</>
			) }
		</div>
	);
};

const SiteAnalyticsPage = () => {
	const parseHash = () => {
		const hash = window.location.hash.replace( '#', '' );
		return hash || 'overview';
	};

	const [ view, setView ] = useState( parseHash );

	useEffect( () => {
		const onHash = () => setView( parseHash() );
		window.addEventListener( 'hashchange', onHash );
		return () => window.removeEventListener( 'hashchange', onHash );
	}, [] );

	const navigate = useCallback( ( key ) => {
		setView( key );
		window.location.hash = key;
	}, [] );

	const sidebarItems = [
		{ key: 'overview', label: __( 'Overview', 'ai-marketing-expert' ), icon: chartBar },
		{ key: 'settings', label: __( 'Settings', 'ai-marketing-expert' ), icon: cog },
	];

	const renderContent = () => {
		switch ( view ) {
			case 'live':
				return <OverviewView initialPeriod="live" />;
			case 'yesterday':
				return <OverviewView initialPeriod="yesterday" />;
			case 'settings':
				return <AnalyticsSettingsView />;
			case 'overview':
			default:
				return <OverviewView initialPeriod="today" />;
		}
	};

	const sidebar = (
		<InternalSidebar
			items={ sidebarItems }
			activeKey={ view === 'settings' ? 'settings' : 'overview' }
			onNavigate={ navigate }
		/>
	);

	return (
		<AppLayout module="site-analytics" sidebar={ sidebar } subHeading={ __( 'Site Analytics', 'ai-marketing-expert' ) }>
			{ renderContent() }
		</AppLayout>
	);
};

export default SiteAnalyticsPage;

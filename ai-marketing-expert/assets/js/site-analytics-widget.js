/**
 * AI Marketing Expert — Interactive WP Dashboard Site Analytics Widget.
 * Zero external dependencies; talks to /aime/v1/analytics/* REST endpoints.
 */
( function () {
	'use strict';

	var cfg = window.aimeAnalyticsWidget;
	if ( ! cfg ) {
		return;
	}

	var root = document.getElementById( 'aime-sa-dashboard-widget' );
	if ( ! root ) {
		return;
	}

	var state = {
		period: 'today',
		tab: 'pages',
		page: 1,
		perPage: 5,
		data: null,
		cities: [],
		liveCount: null,
		loading: false,
	};

	function fmtDur( s ) {
		var sec = Math.max( 0, parseInt( s || 0, 10 ) );
		if ( sec < 60 ) return sec + 's';
		return Math.floor( sec / 60 ) + 'm ' + ( sec % 60 ) + 's';
	}

	function esc( str ) {
		var d = document.createElement( 'div' );
		d.textContent = str == null ? '' : String( str );
		return d.innerHTML;
	}

	function apiFetch( path ) {
		var sep = cfg.restBase.indexOf( '?' ) !== -1 ? '&' : '?';
		var url = cfg.restBase.replace( /\/$/, '' ) + path;
		if ( cfg.restBase.indexOf( 'rest_route=' ) !== -1 && path.indexOf( '?' ) !== -1 ) {
			var parts = path.split( '?' );
			url = cfg.restBase.replace( /\/$/, '' ) + parts[ 0 ] + '&' + parts[ 1 ];
		}
		return fetch( url, {
			credentials: 'same-origin',
			headers: { 'X-WP-Nonce': cfg.nonce },
		} ).then( function ( r ) {
			if ( ! r.ok ) throw new Error( 'HTTP ' + r.status );
			return r.json();
		} );
	}

	function buildTrendSvg( chart ) {
		if ( ! chart || ! chart.length ) {
			return '<div class="aime-dw-empty">No trend data yet for this period.</div>';
		}

		var w = 400;
		var h = 58;
		var padY = 6;
		var vals = chart.map( function ( c ) { return Number( c.pageviews || 0 ); } );
		var peak = Math.max.apply( null, vals.concat( [ 1 ] ) );

		var pts = chart.map( function ( c, i ) {
			var x = chart.length === 1 ? w / 2 : ( i / ( chart.length - 1 ) ) * w;
			var y = h - padY - ( ( Number( c.pageviews || 0 ) / peak ) * ( h - padY * 2 ) );
			return { x: Number( x.toFixed( 1 ) ), y: Number( y.toFixed( 1 ) ), item: c };
		} );

		var line = pts.map( function ( p, idx ) {
			return ( idx === 0 ? 'M' : 'L' ) + p.x + ',' + p.y;
		} ).join( ' ' );
		var area = line + ' L' + pts[ pts.length - 1 ].x + ',' + h + ' L' + pts[ 0 ].x + ',' + h + ' Z';

		var hitAreas = pts.map( function ( p, idx ) {
			return '<circle class="aime-dw-pt" data-idx="' + idx + '" cx="' + p.x + '" cy="' + p.y + '" r="8" fill="#2563EB" fill-opacity="0" stroke="none" style="cursor:pointer;" />';
		} ).join( '' );

		var firstLbl = chart[ 0 ].label || '';
		var midLbl   = chart.length > 2 ? ( chart[ Math.floor( chart.length / 2 ) ].label || '' ) : '';
		var lastLbl  = chart.length > 1 ? ( chart[ chart.length - 1 ].label || '' ) : '';

		return '<div class="aime-dw-svg-wrap">'
			+ '<div class="aime-dw-tooltip" id="aime-dw-tip"></div>'
			+ '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" height="60" preserveAspectRatio="none" style="display:block;overflow:visible;">'
			+ '<defs><linearGradient id="aimeDwGrad" x1="0" y1="0" x2="0" y2="1">'
			+ '<stop offset="0%" stop-color="#2563EB" stop-opacity="0.28"/>'
			+ '<stop offset="100%" stop-color="#2563EB" stop-opacity="0.01"/>'
			+ '</linearGradient></defs>'
			+ '<path d="' + area + '" fill="url(#aimeDwGrad)"/>'
			+ '<path d="' + line + '" fill="none" stroke="#2563EB" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>'
			+ hitAreas
			+ '</svg></div>'
			+ '<div class="aime-dw-axis"><span>' + esc( firstLbl ) + '</span><span>' + esc( midLbl ) + '</span><span>' + esc( lastLbl ) + '</span></div>';
	}

	function renderList() {
		var data = state.data || {};
		var rows = [];

		if ( state.period === 'live' ) {
			if ( state.tab === 'pages' ) {
				rows = ( data.active_pages || [] ).map( function ( p ) {
					var locParts = [];
					if ( p.city ) locParts.push( p.city );
					if ( p.country_name && p.country_name !== 'Unknown / Local' ) locParts.push( p.country_name );
					var locText = locParts.join( ', ' );
					return {
						title: p.title || p.path || p.url,
						url: p.url,
						sub: ( p.country_flag || '🌐' ) + ' ' + ( locText ? locText + ' · ' : '' ) + ( p.url || p.path || '/' ),
						count: p.active_users || 0,
						isLive: true,
					};
				} );
			} else if ( state.tab === 'locations' ) {
				rows = ( data.locations || [] ).map( function ( l ) {
					return {
						title: ( l.flag || '🌐' ) + ' ' + ( l.city ? l.city + ', ' : '' ) + ( l.country_name || 'Unknown' ),
						sub: 'Active right now',
						count: l.visitors || 0,
					};
				} );
			} else if ( state.tab === 'sources' ) {
				rows = ( data.referrers || [] ).map( function ( r ) {
					return {
						title: r.label || 'Direct / None',
						sub: ( r.share || 0 ) + '% share · ' + ( r.pageviews || 0 ) + ' views (last 30m)',
						count: r.visitors || 0,
					};
				} );
			}
		} else if ( state.tab === 'pages' ) {
			rows = ( data.top_pages || [] ).map( function ( p ) {
				return {
					title: p.title || p.path || p.url,
					url: p.url,
					sub: fmtDur( p.avg_duration ) + ' avg time',
					count: p.views || 0,
				};
			} );
		} else if ( state.tab === 'locations' ) {
			if ( state.cities && state.cities.length > 0 ) {
				var totalCityV = state.cities.reduce( function ( s, c ) { return s + Number( c.visitors || 0 ); }, 0 );
				rows = state.cities.map( function ( c ) {
					var pct = totalCityV > 0 ? Math.round( ( Number( c.visitors || 0 ) / totalCityV ) * 1000 ) / 10 : 0;
					return {
						title: ( c.flag || '🌐' ) + ' ' + c.city + ', ' + c.country_name,
						pct: pct,
						isBar: true,
					};
				} );
			} else {
				rows = ( data.countries || [] ).map( function ( c ) {
					return {
						title: ( c.flag || '🌐' ) + ' ' + ( c.name || 'Unknown' ),
						pct: Number( c.share || 0 ),
						isBar: true,
					};
				} );
			}
		} else if ( state.tab === 'sources' ) {
			rows = ( data.referrers || [] ).map( function ( r ) {
				return {
					title: r.label || 'Direct / None',
					pct: Number( r.share || 0 ),
					isBar: true,
				};
			} );
		}

		if ( ! rows.length ) {
			return '<div class="aime-dw-empty">No records for this view yet.</div>';
		}

		var totalPages = Math.max( 1, Math.ceil( rows.length / state.perPage ) );
		if ( state.page > totalPages ) state.page = totalPages;
		var start = ( state.page - 1 ) * state.perPage;
		var slice = rows.slice( start, start + state.perPage );

		var html = '<ul class="aime-dw-rows">';
		slice.forEach( function ( r ) {
			html += '<li class="aime-dw-row' + ( r.isLive ? ' aime-dw-row--live' : '' ) + '"><div class="aime-dw-row-main">';
			if ( r.url ) {
				html += '<a class="aime-dw-row-title" href="' + esc( r.url ) + '" target="_blank" rel="noopener noreferrer">' + esc( r.title ) + '</a>';
			} else {
				html += '<span class="aime-dw-row-title">' + esc( r.title ) + '</span>';
			}
			if ( r.sub ) {
				html += '<div class="aime-dw-row-sub">' + esc( r.sub ) + '</div>';
			}
			html += '</div>';
			if ( r.isBar ) {
				var pctVal = Math.min( 100, Math.max( 0, Number( r.pct || 0 ) ) );
				html += '<div class="aime-dw-bar-wrap"><div class="aime-dw-bar-track"><div class="aime-dw-bar-fill" style="width:' + pctVal + '%"></div></div><span class="aime-dw-pct">' + pctVal + '%</span></div>';
			} else if ( r.isLive ) {
				html += '<span class="aime-dw-count-pill aime-dw-count-pill--live">' + Number( r.count || 0 ).toLocaleString() + ' viewing now</span>';
			} else {
				html += '<span class="aime-dw-count-pill">' + Number( r.count || 0 ).toLocaleString() + '</span>';
			}
			html += '</li>';
		} );
		html += '</ul>';

		if ( rows.length > state.perPage ) {
			var end = Math.min( rows.length, start + state.perPage );
			var prevSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="15 18 9 12 15 6"/></svg>';
			var nextSvg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="9 18 15 12 9 6"/></svg>';
			html += '<div class="aime-dw-pager"><span>' + ( start + 1 ) + '–' + end + ' of ' + rows.length + '</span>'
				+ '<div class="aime-dw-pager-btns">'
				+ '<button type="button" class="aime-dw-pager-btn" data-dir="-1" aria-label="Previous page"' + ( state.page <= 1 ? ' disabled' : '' ) + '>' + prevSvg + '</button>'
				+ '<button type="button" class="aime-dw-pager-btn" data-dir="1" aria-label="Next page"' + ( state.page >= totalPages ? ' disabled' : '' ) + '>' + nextSvg + '</button>'
				+ '</div></div>';
		}

		return html;
	}

	function render() {
		var periods = cfg.periods || [
			{ key: 'today', label: 'Today' },
			{ key: '3days', label: '3D' },
			{ key: '7days', label: '7D' },
			{ key: '30days', label: '30D' },
		];

		var d = state.data || {};
		var summary = d.summary || {};
		var visitors = state.period === 'live' ? ( d.active_now || 0 ) : ( summary.visitors || 0 );
		var views    = state.period === 'live' ? ( ( d.active_pages || [] ).length ) : ( summary.pageviews || 0 );
		var avgTime  = state.period === 'live' ? 'Live' : fmtDur( summary.avg_duration || 0 );

		var chart = Array.isArray( d.chart ) ? d.chart : [];
		var peak = chart.reduce( function ( m, c ) { return Math.max( m, Number( c.pageviews || 0 ) ); }, 0 );
		var trendTitle = state.period === 'today' ? "Today's Hourly Trend"
			: state.period === 'yesterday' ? "Yesterday's Hourly Trend"
			: state.period === 'live' ? 'Live Pulse (Last 30m)'
			: 'Daily Traffic Trend';

		var html = '<div class="aime-dw-top">';
		if ( cfg.showLivePill ) {
			var liveNum = state.liveCount !== null ? state.liveCount : ( state.period === 'live' ? visitors : 0 );
			html += '<span class="aime-dw-live-pill"><span class="aime-dw-live-dot"></span>Live: ' + Number( liveNum ).toLocaleString() + ' online</span>';
		}
		html += '<div class="aime-dw-periods">';
		periods.forEach( function ( p ) {
			html += '<button type="button" class="aime-dw-period-btn' + ( state.period === p.key ? ' is-active' : '' ) + '" data-period="' + esc( p.key ) + '">' + esc( p.label ) + '</button>';
		} );
		html += '</div></div>';

		html += '<div class="aime-dw-body' + ( state.loading ? ' is-loading' : '' ) + '">';

		html += '<div class="aime-dw-kpis">'
			+ '<div class="aime-dw-kpi"><div class="aime-dw-kpi-label">' + ( state.period === 'live' ? 'Active Now' : 'Visitors' ) + '</div><div class="aime-dw-kpi-val">' + Number( visitors ).toLocaleString() + '</div></div>'
			+ '<div class="aime-dw-kpi"><div class="aime-dw-kpi-label">' + ( state.period === 'live' ? 'Active Pages' : 'Pageviews' ) + '</div><div class="aime-dw-kpi-val">' + Number( views ).toLocaleString() + '</div></div>'
			+ '<div class="aime-dw-kpi"><div class="aime-dw-kpi-label">Avg Time</div><div class="aime-dw-kpi-val">' + esc( avgTime ) + '</div></div>'
			+ '</div>';

		html += '<div class="aime-dw-trend-card">'
			+ '<div class="aime-dw-trend-head"><span class="aime-dw-trend-title"><span class="dashicons dashicons-chart-area"></span> ' + esc( trendTitle ) + '</span><span class="aime-dw-trend-peak">Peak: <strong>' + peak.toLocaleString() + '</strong></span></div>'
			+ buildTrendSvg( chart )
			+ '</div>';

		html += '<div class="aime-dw-list-card">'
			+ '<div class="aime-dw-tabs">'
			+ '<button type="button" class="aime-dw-tab' + ( state.tab === 'pages' ? ' is-active' : '' ) + '" data-tab="pages">' + ( state.period === 'live' ? '<span class="aime-dw-live-dot" style="margin-right:3px;"></span>Live Pages' : '<span class="dashicons dashicons-media-document"></span>Pages' ) + '</button>'
			+ '<button type="button" class="aime-dw-tab' + ( state.tab === 'locations' ? ' is-active' : '' ) + '" data-tab="locations"><span class="dashicons dashicons-admin-site-alt3"></span>Locations</button>'
			+ '<button type="button" class="aime-dw-tab' + ( state.tab === 'sources' ? ' is-active' : '' ) + '" data-tab="sources"><span class="dashicons dashicons-external"></span>Sources</button>'
			+ '</div>'
			+ renderList()
			+ '</div>';

		html += '</div>';

		if ( ! cfg.showLivePill && cfg.livePromoUrl ) {
			html += '<div class="aime-dw-pro-hint">'
				+ '<span>Live visitors, Yesterday &amp; City breakdown available in Pro Add-on.</span>'
				+ '<a class="aime-dw-link" href="' + esc( cfg.livePromoUrl ) + '">Explore →</a>'
				+ '</div>';
		}

		html += '<div class="aime-dw-footer">'
			+ '<span>🛡️ 100% Self-Hosted &amp; Cookie-Free</span>'
			+ '<div class="aime-dw-footer-actions">'
			+ '<a class="aime-dw-link" href="' + esc( cfg.fullUrl ) + '">Full Analytics →</a>'
			+ '<button type="button" class="aime-dw-refresh" id="aime-dw-refresh">' + ( state.loading ? 'Refreshing...' : '↻ Refresh' ) + '</button>'
			+ '</div></div>';

		root.innerHTML = html;

		// Bind events
		root.querySelectorAll( '[data-period]' ).forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				var p = btn.getAttribute( 'data-period' );
				if ( p && p !== state.period ) {
					state.period = p;
					state.page = 1;
					if ( p === 'live' && state.tab === 'sources' ) state.tab = 'pages';
					loadData( true );
				}
			} );
		} );

		root.querySelectorAll( '[data-tab]' ).forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				state.tab = btn.getAttribute( 'data-tab' );
				state.page = 1;
				render();
			} );
		} );

		root.querySelectorAll( '[data-dir]' ).forEach( function ( btn ) {
			btn.addEventListener( 'click', function () {
				state.page += parseInt( btn.getAttribute( 'data-dir' ), 10 );
				render();
			} );
		} );

		var refBtn = document.getElementById( 'aime-dw-refresh' );
		if ( refBtn ) {
			refBtn.addEventListener( 'click', function () { loadData( true ); } );
		}

		var tip = document.getElementById( 'aime-dw-tip' );
		if ( tip && chart.length ) {
			root.querySelectorAll( '.aime-dw-pt' ).forEach( function ( pt ) {
				pt.addEventListener( 'mouseenter', function () {
					var idx = parseInt( pt.getAttribute( 'data-idx' ), 10 );
					var c = chart[ idx ];
					if ( c ) {
						tip.textContent = ( c.label || '' ) + ': ' + Number( c.pageviews || 0 ) + ' views · ' + Number( c.visitors || 0 ) + ' visitors';
						tip.classList.add( 'is-visible' );
					}
				} );
				pt.addEventListener( 'mouseleave', function () {
					tip.classList.remove( 'is-visible' );
				} );
			} );
		}
	}

	var reqSeq = 0;

	function loadData( forceRefresh ) {
		var mySeq = ++reqSeq;
		var targetPeriod = state.period;

		state.loading = true;
		render();

		var mainReq;
		if ( targetPeriod === 'live' ) {
			mainReq = apiFetch( '/analytics/live' );
		} else if ( targetPeriod === 'yesterday' ) {
			mainReq = apiFetch( '/analytics/yesterday' );
		} else {
			mainReq = apiFetch( '/analytics/overview?period=' + encodeURIComponent( targetPeriod ) );
		}

		var fetchLive = cfg.showLivePill && targetPeriod !== 'live' && ( forceRefresh || state.liveCount === null );
		var tasks = [ mainReq ];
		if ( fetchLive ) {
			tasks.push( apiFetch( '/analytics/live' ).catch( function () { return null; } ) );
		}
		if ( cfg.citiesEnabled && targetPeriod !== 'live' ) {
			tasks.push( apiFetch( '/analytics/cities?period=' + encodeURIComponent( targetPeriod ) ).catch( function () { return null; } ) );
		}

		Promise.all( tasks )
			.then( function ( results ) {
				// Discard stale responses if the user already switched to another tab.
				if ( mySeq !== reqSeq ) {
					return;
				}
				state.data = results[ 0 ] || {};
				var idx = 1;
				if ( fetchLive ) {
					var liveRes = results[ idx++ ];
					if ( liveRes && typeof liveRes.active_now !== 'undefined' ) {
						state.liveCount = liveRes.active_now;
					}
				} else if ( targetPeriod === 'live' ) {
					state.liveCount = state.data.active_now || 0;
				}
				if ( cfg.citiesEnabled && targetPeriod !== 'live' ) {
					var cityRes = results[ idx++ ];
					state.cities = ( cityRes && Array.isArray( cityRes.cities ) ) ? cityRes.cities : [];
				} else {
					state.cities = [];
				}
			} )
			.catch( function () {} )
			.finally( function () {
				if ( mySeq !== reqSeq ) {
					return;
				}
				state.loading = false;
				render();
			} );
	}

	// Render immediately from server-preloaded PHP data (0ms, zero REST round-trips on page load).
	if ( cfg.initialData && typeof cfg.initialData === 'object' ) {
		state.data = cfg.initialData;
		if ( typeof cfg.initialLiveCount === 'number' ) {
			state.liveCount = cfg.initialLiveCount;
		}
		if ( Array.isArray( cfg.initialCities ) ) {
			state.cities = cfg.initialCities;
		}
		state.loading = false;
		render();
	} else {
		loadData( true );
	}
} )();

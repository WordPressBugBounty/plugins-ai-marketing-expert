/**
 * AI Marketing Expert — Lightweight Privacy-First Site Analytics Tracker (< 3KB).
 * Cookieless, deferred, zero external dependencies.
 */
( function () {
	'use strict';

	if ( typeof window === 'undefined' || typeof window.aimeAnalyticsConfig === 'undefined' ) {
		return;
	}

	var config = window.aimeAnalyticsConfig;
	var hitId = 0;
	var activeSeconds = 0;
	var lastActiveTime = Date.now();
	var pingInterval = null;
	var isUnloading = false;

	var sessionKey = 'aime_sa_sid';
	var sessionId = '';
	try {
		sessionId = window.sessionStorage ? window.sessionStorage.getItem( sessionKey ) : '';
		if ( ! sessionId ) {
			sessionId = Math.random().toString( 36 ).substring( 2, 15 ) + Math.random().toString( 36 ).substring( 2, 15 );
			if ( window.sessionStorage ) {
				window.sessionStorage.setItem( sessionKey, sessionId );
			}
		}
	} catch ( e ) {
		sessionId = Math.random().toString( 36 ).substring( 2, 15 );
	}

	function sendHit() {
		var params = new URLSearchParams();
		params.append( 'action', 'aime_analytics_hit' );
		params.append( 'nonce', config.nonce );
		params.append( 'session_id', sessionId );
		params.append( 'page_url', window.location.href );
		params.append( 'page_title', document.title || config.title || '' );
		params.append( 'referrer', document.referrer || '' );

		fetch( config.ajaxUrl, {
			method: 'POST',
			headers: {
				'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
			},
			body: params.toString(),
		} )
			.then( function ( res ) {
				return res.json();
			} )
			.then( function ( data ) {
				if ( data && data.success && data.data && data.data.hit_id ) {
					hitId = data.data.hit_id;
				}
			} )
			.catch( function () {
				// Silent fail — never affect frontend experience.
			} );
	}

	function updateDuration() {
		var now = Date.now();
		if ( document.visibilityState === 'visible' ) {
			var diff = Math.round( ( now - lastActiveTime ) / 1000 );
			if ( diff > 0 && diff < 35 ) {
				activeSeconds += diff;
			}
		}
		lastActiveTime = now;
	}

	function sendPing( isFinal ) {
		updateDuration();

		var params = new URLSearchParams();
		params.append( 'action', 'aime_analytics_ping' );
		params.append( 'nonce', config.nonce );
		params.append( 'hit_id', String( hitId ) );
		params.append( 'page_url', window.location.href );
		params.append( 'duration', String( activeSeconds ) );

		if ( isFinal && navigator.sendBeacon ) {
			try {
				navigator.sendBeacon( config.ajaxUrl, params );
				return;
			} catch ( e ) {
				// Fallback to fetch keepalive.
			}
		}

		try {
			fetch( config.ajaxUrl, {
				method: 'POST',
				headers: {
					'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
				},
				body: params.toString(),
				keepalive: !! isFinal,
			} ).catch( function () {} );
		} catch ( err ) {}
	}

	if ( document.readyState === 'complete' || document.readyState === 'interactive' ) {
		sendHit();
	} else {
		document.addEventListener( 'DOMContentLoaded', sendHit );
	}

	pingInterval = setInterval( function () {
		if ( document.visibilityState === 'visible' ) {
			sendPing( false );
		}
	}, 25000 );

	document.addEventListener( 'visibilitychange', function () {
		if ( document.visibilityState === 'hidden' ) {
			sendPing( false );
		} else {
			lastActiveTime = Date.now();
		}
	} );

	window.addEventListener( 'pagehide', function () {
		if ( ! isUnloading ) {
			isUnloading = true;
			if ( pingInterval ) {
				clearInterval( pingInterval );
			}
			sendPing( true );
		}
	} );
} )();

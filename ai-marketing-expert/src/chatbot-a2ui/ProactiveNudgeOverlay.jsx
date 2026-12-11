/**
 * Pro Widget Overlay: Proactive Greeting Nudge bubble above the chat launcher.
 */

import { useState, useEffect } from '@wordpress/element';

const ProactiveNudgeOverlay = ( { config, isOpen, onOpen } ) => {
	const nudge = config?.proactiveNudge;
	const [ visible, setVisible ] = useState( false );
	const [ dismissed, setDismissed ] = useState( false );

	const storageKey = `aime_nudge_dismissed_${ config?.botId || 0 }`;

	useEffect( () => {
		if ( ! nudge?.enabled || ! nudge?.message || isOpen || dismissed ) {
			setVisible( false );
			return;
		}
		try {
			if ( window.sessionStorage?.getItem( storageKey ) === '1' ) {
				setDismissed( true );
				return;
			}
		} catch ( e ) {
			// sessionStorage may be blocked in strict privacy modes.
		}

		const delayMs = Math.max( 1, Number( nudge.delay_seconds || 10 ) ) * 1000;
		const timer = setTimeout( () => {
			setVisible( true );
		}, delayMs );

		return () => clearTimeout( timer );
	}, [ nudge?.enabled, nudge?.message, nudge?.delay_seconds, isOpen, dismissed, storageKey ] );

	if ( ! visible || isOpen || ! nudge?.message ) {
		return null;
	}

	const handleDismiss = ( e ) => {
		e.stopPropagation();
		setVisible( false );
		setDismissed( true );
		try {
			window.sessionStorage?.setItem( storageKey, '1' );
		} catch ( err ) {
			// ignore
		}
	};

	const handleOpen = () => {
		setVisible( false );
		setDismissed( true );
		try {
			window.sessionStorage?.setItem( storageKey, '1' );
		} catch ( err ) {
			// ignore
		}
		if ( onOpen ) onOpen();
	};

	return (
		<div className="aime-pro-nudge" role="status" aria-live="polite">
			<button
				type="button"
				className="aime-pro-nudge__close"
				onClick={ handleDismiss }
				aria-label="Dismiss greeting"
			>
				&times;
			</button>
			<button
				type="button"
				className="aime-pro-nudge__body"
				onClick={ handleOpen }
			>
				<span className="aime-pro-nudge__name">{ config.bot_name || 'Chat Assistant' }</span>
				<span className="aime-pro-nudge__msg">{ nudge.message }</span>
			</button>
		</div>
	);
};

export default ProactiveNudgeOverlay;

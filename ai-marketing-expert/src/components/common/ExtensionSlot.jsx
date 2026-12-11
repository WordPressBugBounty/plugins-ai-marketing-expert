/**
 * ExtensionSlot — renders a UI component registered by an external add-on
 * via `window.aimeSDK.registerSlot( name, Component )`, or falls back cleanly.
 */

import { useState, useEffect } from '@wordpress/element';

const ExtensionSlot = ( { name, fallback = null, ...props } ) => {
	const [ Comp, setComp ] = useState( () => window.aimeSDK?.getSlot?.( name ) || null );

	useEffect( () => {
		const sync = () => {
			const Registered = window.aimeSDK?.getSlot?.( name ) || null;
			setComp( () => Registered );
		};
		sync();
		window.addEventListener( 'aime:extensions-updated', sync );
		return () => window.removeEventListener( 'aime:extensions-updated', sync );
	}, [ name ] );

	if ( Comp ) {
		return <Comp { ...props } />;
	}
	return fallback;
};

export default ExtensionSlot;

/**
 * AI Marketing Expert Pro — Google A2UI WooCommerce & Proactive Nudge Widget Extensions.
 */

import A2uiSurfaceRenderer from './A2uiSurfaceRenderer';
import ProactiveNudgeOverlay from './ProactiveNudgeOverlay';
import './a2ui.scss';

if ( window.aimeChatWidget ) {
	if ( typeof window.aimeChatWidget.registerRenderer === 'function' ) {
		window.aimeChatWidget.registerRenderer( 'a2ui_surface', A2uiSurfaceRenderer );
	}
	if ( typeof window.aimeChatWidget.registerLauncherOverlay === 'function' ) {
		window.aimeChatWidget.registerLauncherOverlay( ProactiveNudgeOverlay );
	}
}

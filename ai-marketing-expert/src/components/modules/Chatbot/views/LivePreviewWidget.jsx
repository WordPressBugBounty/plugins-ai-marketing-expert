/**
 * Live Widget Preview + Interactive Test Chat for BotEditor.
 */

import { useState, useRef, useEffect } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button } from '@aime/wp-components';
import useApi from '../../../../hooks/useApi';

const THEME_PALETTES = {
	default: { bg: '#ffffff', text: '#1f2937', aiBg: '#f3f4f6', aiText: '#1f2937', border: '#e5e7eb', inputBg: '#f9fafb' },
	modern:  { bg: '#1e1b4b', text: '#e0e7ff', aiBg: '#312e81', aiText: '#e0e7ff', border: 'rgba(255,255,255,0.12)', inputBg: '#312e81' },
	minimal: { bg: '#ffffff', text: '#064e3b', aiBg: '#ecfdf5', aiText: '#064e3b', border: '#d1fae5', inputBg: '#f0fdf4' },
};

const LivePreviewWidget = ( { bot, botId, isNew } ) => {
	const { post } = useApi();
	const [ testMessages, setTestMessages ] = useState( [] );
	const [ inputText, setInputText ] = useState( '' );
	const [ sending, setSending ] = useState( false );
	const [ testSession, setTestSession ] = useState( null ); // { convId, visitorId, token }
	const [ testError, setTestError ] = useState( '' );
	const listRef = useRef( null );

	const themeKey = bot?.theme_id || 'default';
	const pal = THEME_PALETTES[ themeKey ] || THEME_PALETTES.default;
	const primary = bot?.primary_color || '#4f46e5';
	const headerBg = themeKey === 'minimal' ? '#ffffff' : primary;
	const headerText = themeKey === 'minimal' ? primary : '#ffffff';
	const welcome = bot?.welcome_message?.trim() || __( 'Hi! How can I help you today?', 'ai-marketing-expert' );
	const starters = Array.isArray( bot?.starter_prompts ) ? bot.starter_prompts.filter( ( s ) => s && s.trim() ) : [];
	const nudge = bot?.proactive_nudge;

	useEffect( () => {
		if ( listRef.current ) {
			listRef.current.scrollTop = listRef.current.scrollHeight;
		}
	}, [ testMessages, sending ] );

	const handleReset = () => {
		setTestMessages( [] );
		setTestSession( null );
		setTestError( '' );
		setInputText( '' );
	};

	const sendTestMessage = async ( rawText ) => {
		const content = String( rawText ?? inputText ).trim();
		if ( ! content || sending ) return;

		setTestError( '' );
		setInputText( '' );
		setTestMessages( ( prev ) => [ ...prev, { role: 'visitor', text: content } ] );

		if ( isNew || ! botId ) {
			setTestMessages( ( prev ) => [
				...prev,
				{
					role: 'ai',
					text: __( 'Preview mode: Save this chatbot first to test live AI & Knowledge Base replies.', 'ai-marketing-expert' ),
				},
			] );
			return;
		}

		setSending( true );
		try {
			let session = testSession;
			if ( ! session?.convId || ! session?.token ) {
				const visitorId = `admin_preview_${ botId }_${ Date.now() }`;
				const startRes = await post( '/chatbot/public/start', {
					bot_id: Number( botId ),
					visitor_id: visitorId,
					page_url: window.location.href,
				} );
				session = {
					convId: Number( startRes?.conversation_id || startRes?.id || 0 ),
					visitorId,
					token: String( startRes?.conversation_token || '' ),
				};
				setTestSession( session );
			}

			const msgRes = await post( '/chatbot/public/message', {
				conversation_id: session.convId,
				visitor_id: session.visitorId,
				conversation_token: session.token,
				content,
			} );

			const replyText =
				msgRes?.ai_response?.content ||
				msgRes?.ai_message?.content ||
				msgRes?.reply ||
				msgRes?.message ||
				__( 'Reply received.', 'ai-marketing-expert' );

			setTestMessages( ( prev ) => [ ...prev, { role: 'ai', text: replyText } ] );
		} catch ( err ) {
			setTestError( err?.message || __( 'Could not reach AI provider. Check your AI provider settings.', 'ai-marketing-expert' ) );
		} finally {
			setSending( false );
		}
	};

	return (
		<div className="aime-live-preview-wrap">
			<div className="aime-live-preview-header">
				<div>
					<strong>{ __( 'Live Widget Preview', 'ai-marketing-expert' ) }</strong>
					<span>
						{ isNew
							? __( 'Visual preview (save bot to test live AI)', 'ai-marketing-expert' )
							: __( 'Interactive preview — test live AI replies below', 'ai-marketing-expert' ) }
					</span>
				</div>
				{ testMessages.length > 0 && (
					<Button variant="link" onClick={ handleReset }>
						{ __( 'Reset', 'ai-marketing-expert' ) }
					</Button>
				) }
			</div>

			<div
				className="aime-preview-phone"
				style={ {
					background: pal.bg,
					color: pal.text,
					borderColor: pal.border,
				} }
			>
				{ /* Widget Header */ }
				<div
					className="aime-preview-win-head"
					style={ {
						background: headerBg,
						color: headerText,
						borderBottom: themeKey === 'minimal' ? `1px solid ${ pal.border }` : 'none',
					} }
				>
					<div className="aime-preview-avatar" style={ { background: themeKey === 'minimal' ? primary : 'rgba(255,255,255,0.2)', color: '#fff' } }>
						<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
							<path d="M12 2a2 2 0 012 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 017 7h1a1 1 0 011 1v3a1 1 0 01-1 1h-1v1a2 2 0 01-2 2H5a2 2 0 01-2-2v-1H2a1 1 0 01-1-1v-3a1 1 0 011-1h1a7 7 0 017-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 012-2z"/>
						</svg>
					</div>
					<div>
						<div className="aime-preview-bot-name">{ bot?.name || __( 'Chat Assistant', 'ai-marketing-expert' ) }</div>
						<div className="aime-preview-bot-status">{ sending ? __( 'Typing…', 'ai-marketing-expert' ) : __( 'Online', 'ai-marketing-expert' ) }</div>
					</div>
				</div>

				{ /* Messages */ }
				<div className="aime-preview-messages" ref={ listRef }>
					<div
						className="aime-preview-msg aime-preview-msg--ai"
						style={ { background: pal.aiBg, color: pal.aiText } }
					>
						{ welcome }
					</div>

					{ testMessages.map( ( m, idx ) => (
						<div
							key={ idx }
							className={ `aime-preview-msg aime-preview-msg--${ m.role }` }
							style={
								m.role === 'visitor'
									? { background: primary, color: '#ffffff' }
									: { background: pal.aiBg, color: pal.aiText }
							}
						>
							{ m.text }
						</div>
					) ) }

					{ sending && (
						<div className="aime-preview-msg aime-preview-msg--ai" style={ { background: pal.aiBg, color: pal.aiText, opacity: 0.75 } }>
							{ __( 'Thinking…', 'ai-marketing-expert' ) }
						</div>
					) }

					{ testError && (
						<div className="aime-preview-error">{ testError }</div>
					) }
				</div>

				{ /* Starter Chips */ }
				{ starters.length > 0 && testMessages.length === 0 && (
					<div className="aime-preview-starters">
						{ starters.map( ( prompt, idx ) => (
							<button
								key={ idx }
								type="button"
								className="aime-preview-chip"
								style={ { borderColor: primary, color: primary } }
								onClick={ () => sendTestMessage( prompt ) }
							>
								{ prompt }
							</button>
						) ) }
					</div>
				) }

				{ /* Test Input Bar */ }
				<form
					className="aime-preview-input"
					style={ { borderTopColor: pal.border, background: pal.inputBg } }
					onSubmit={ ( e ) => {
						e.preventDefault();
						sendTestMessage();
					} }
				>
					<input
						type="text"
						value={ inputText }
						onChange={ ( e ) => setInputText( e.target.value ) }
						placeholder={ __( 'Type a test message…', 'ai-marketing-expert' ) }
						style={ { color: pal.text } }
						disabled={ sending }
					/>
					<button
						type="submit"
						style={ { background: primary, color: '#ffffff' } }
						disabled={ sending || ! inputText.trim() }
					>
						{ __( 'Send', 'ai-marketing-expert' ) }
					</button>
				</form>
			</div>

			{ /* Proactive Nudge Preview (when Pro nudge is enabled) */ }
			{ window.aimeSDK?.hasSlot?.( 'chatbot.editor.proactive_nudge' ) && nudge?.enabled && nudge?.message && (
				<div className="aime-preview-nudge-card">
					<span className="aime-preview-nudge-label">
						{ __( 'Proactive Greeting Nudge', 'ai-marketing-expert' ) } ({ nudge.delay_seconds || 10 }s)
					</span>
					<div className="aime-preview-nudge-bubble">
						<strong style={ { color: primary } }>{ bot?.name || __( 'Chat Assistant', 'ai-marketing-expert' ) }</strong>
						<span>{ nudge.message }</span>
					</div>
				</div>
			) }
		</div>
	);
};

export default LivePreviewWidget;

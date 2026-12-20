/**
 * Conversation View - Frontend widget-style message thread with live admin reply (human takeover).
 */

import { useState, useEffect, useCallback, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, TextControl, TextareaControl } from '@aime/wp-components';
import useApi from '../../../../hooks/useApi';
import Card from '../../../common/Card';
import ExtensionSlot from '../../../common/ExtensionSlot';
import ChatbotProPromo from '../ChatbotProPromo';
import Loader from '../../../common/Loader';
import Notice from '../../../common/Notice';
import { toast } from '../../../common/Toast';
import { renderMarkdown } from '../../../../utils/renderMessage';
import sanitizeHtml from '../../../../utils/sanitizeHtml';

const THEME_PALETTES = {
	default: {
		bg: '#ffffff',
		text: '#1f2937',
		aiBg: '#f3f4f6',
		aiText: '#1f2937',
		border: '#e5e7eb',
		inputBg: '#f9fafb',
		fieldBg: '#ffffff',
		fieldBorder: '#d1d5db',
		placeholder: '#9ca3af',
		systemBg: 'rgba(148, 163, 184, 0.16)',
		systemText: '#64748b',
		muted: '#6b7280',
	},
	modern: {
		bg: '#1e1b4b',
		text: '#e0e7ff',
		aiBg: '#312e81',
		aiText: '#e0e7ff',
		border: 'rgba(255,255,255,0.14)',
		inputBg: '#252160',
		fieldBg: '#1e1b4b',
		fieldBorder: 'rgba(224,231,255,0.24)',
		placeholder: '#a5b4fc',
		systemBg: 'rgba(255, 255, 255, 0.12)',
		systemText: '#c7d2fe',
		muted: '#a5b4fc',
	},
	minimal: {
		bg: '#ffffff',
		text: '#064e3b',
		aiBg: '#ecfdf5',
		aiText: '#064e3b',
		border: '#d1fae5',
		inputBg: '#f0fdf4',
		fieldBg: '#ffffff',
		fieldBorder: '#a7f3d0',
		placeholder: '#6ee7b7',
		systemBg: 'rgba(16, 185, 129, 0.12)',
		systemText: '#047857',
		muted: '#047857',
	},
};

const formatMessageTime = ( dt ) => {
	if ( ! dt ) return '';
	const d = ( dt.includes( 'T' ) || dt.endsWith( 'Z' ) )
		? new Date( dt )
		: new Date( dt.replace( ' ', 'T' ) + 'Z' );
	if ( isNaN( d.getTime() ) ) return dt;
	return d.toLocaleTimeString( [], { hour: '2-digit', minute: '2-digit' } );
};

const ConversationView = ( { id, onBack } ) => {
	const { get, post, loading, error, clearError } = useApi();
	const [ conversation, setConversation ] = useState( null );
	const [ messages, setMessages ] = useState( [] );
	const [ reply, setReply ] = useState( '' );
	const [ sending, setSending ] = useState( false );
	const [ takingOver, setTakingOver ] = useState( false );
	const [ kbDraft, setKbDraft ] = useState( null ); // { msgId, question, answer }
	const [ savingKb, setSavingKb ] = useState( false );
	const [ savedKbIds, setSavedKbIds ] = useState( {} );
	const messagesEndRef = useRef( null );
	const threadRef = useRef( null );
	const replyInputRef = useRef( null );
	// Only auto-scroll when the admin is already near the bottom, so reading
	// earlier messages is not interrupted by the 5s polling refresh.
	const isNearBottomRef = useRef( true );
	const prevCountRef = useRef( 0 );

	const fetchConversation = useCallback( async () => {
		try {
			const res = await get( `/chatbot/conversations/${ id }` );
			setConversation( res.conversation || res );
			setMessages( res.messages || [] );
		} catch ( e ) {
			// silent
		}
	}, [ get, id ] );

	useEffect( () => {
		fetchConversation();
	}, [ fetchConversation ] );

	/* Auto-refresh messages every 5 seconds for live chat experience */
	const fetchRef = useRef( fetchConversation );
	fetchRef.current = fetchConversation;
	useEffect( () => {
		const interval = setInterval( () => {
			fetchRef.current();
		}, 5000 );
		return () => clearInterval( interval );
	}, [] );

	const handleThreadScroll = useCallback( () => {
		const el = threadRef.current;
		if ( ! el ) return;
		const distanceFromBottom =
			el.scrollHeight - el.scrollTop - el.clientHeight;
		isNearBottomRef.current = distanceFromBottom < 80;
	}, [] );

	useEffect( () => {
		const grew = messages.length > prevCountRef.current;
		const isFirstLoad = prevCountRef.current === 0;
		prevCountRef.current = messages.length;
		// Scroll on first load, or on new messages only while near the bottom.
		if ( isFirstLoad || ( grew && isNearBottomRef.current ) ) {
			messagesEndRef.current?.scrollIntoView( {
				behavior: isFirstLoad ? 'auto' : 'smooth',
			} );
		}
	}, [ messages ] );

	const handleTakeover = async () => {
		if ( takingOver ) return;
		setTakingOver( true );
		try {
			await post( `/chatbot/conversations/${ id }/takeover` );
			setConversation( ( prev ) => ( prev ? { ...prev, status: 'human_takeover' } : prev ) );
			toast( __( 'You have taken over this conversation.', 'ai-marketing-expert' ) );
			await fetchConversation();
			setTimeout( () => replyInputRef.current?.focus(), 60 );
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			setTakingOver( false );
		}
	};

	const handleClose = async () => {
		try {
			await post( `/chatbot/conversations/${ id }/close` );
			toast( __( 'Conversation closed.', 'ai-marketing-expert' ) );
			fetchConversation();
		} catch ( e ) {
			toast( e.message, 'error' );
		}
	};

	const handleSendReply = async ( e ) => {
		if ( e?.preventDefault ) e.preventDefault();
		if ( ! reply.trim() || sending ) return;
		setSending( true );
		try {
			await post( `/chatbot/conversations/${ id }/message`, { content: reply.trim() } );
			setReply( '' );
			isNearBottomRef.current = true;
			await fetchConversation();
			replyInputRef.current?.focus();
		} catch ( err ) {
			toast( err.message, 'error' );
		} finally {
			setSending( false );
		}
	};

	const handleReplyKeyDown = ( e ) => {
		if ( e.key === 'Enter' && ! e.shiftKey ) {
			e.preventDefault();
			handleSendReply();
		}
	};

	const openKbDraft = ( msg, idx ) => {
		const nextReply = messages.slice( idx + 1 ).find( ( m ) => m.sender_type === 'ai' || m.sender_type === 'bot' || m.sender_type === 'agent' );
		setKbDraft( {
			msgId: msg.id,
			question: String( msg.content || '' ).trim(),
			answer: nextReply ? String( nextReply.content || '' ).trim() : '',
		} );
	};

	const handleSaveToKb = async () => {
		if ( ! kbDraft || ! conversation?.bot_id ) return;
		if ( ! kbDraft.question.trim() || ! kbDraft.answer.trim() ) {
			toast( __( 'Please enter both a question and an answer.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setSavingKb( true );
		try {
			await post( `/chatbot/bots/${ conversation.bot_id }/knowledge`, {
				type: 'qa_pair',
				question: kbDraft.question.trim(),
				answer: kbDraft.answer.trim(),
			} );
			setSavedKbIds( ( prev ) => ( { ...prev, [ kbDraft.msgId ]: true } ) );
			setKbDraft( null );
			toast( __( 'Saved to Knowledge Base! The bot will use this answer in future chats.', 'ai-marketing-expert' ), 'success' );
		} catch ( e ) {
			toast( e.message || __( 'Could not save to Knowledge Base.', 'ai-marketing-expert' ), 'error' );
		} finally {
			setSavingKb( false );
		}
	};

	const handleExport = async () => {
		try {
			const res = await get( `/chatbot/conversations/${ id }/export` );
			const blob = new Blob( [ res.csv || '' ], { type: 'text/csv' } );
			const url = URL.createObjectURL( blob );
			const a = document.createElement( 'a' );
			a.href = url;
			a.download = `conversation-${ id }.csv`;
			a.click();
			URL.revokeObjectURL( url );
		} catch ( e ) {
			toast( e.message, 'error' );
		}
	};

	if ( loading && ! conversation ) {
		return <Loader variant="lines" text={ __( 'Loading conversation...', 'ai-marketing-expert' ) } />;
	}

	if ( ! conversation ) return null;

	const isActive = conversation.status === 'active' || conversation.status === 'human_takeover';
	const isTakeover = conversation.status === 'human_takeover';
	const hasProTakeover = !! window.aimeSDK?.hasSlot?.( 'chatbot.conversation.actions' );

	// Match the bot's exact frontend widget theme & colors.
	const themeKey = conversation.bot_theme_id || 'default';
	const pal = THEME_PALETTES[ themeKey ] || THEME_PALETTES.default;
	const primary = conversation.bot_theme_config?.primary_color || '#4f46e5';
	const headerBg = themeKey === 'minimal' ? '#ffffff' : primary;
	const headerText = themeKey === 'minimal' ? primary : '#ffffff';

	const statusText = isTakeover
		? __( 'Human Agent Live', 'ai-marketing-expert' )
		: conversation.status === 'active'
			? __( 'Online — AI Active', 'ai-marketing-expert' )
			: __( 'Conversation Closed', 'ai-marketing-expert' );

	return (
		<div className="aime-conversation-view">
			{ error && <Notice type="error" message={ error } dismissible onDismiss={ clearError } /> }

			<div className="aime-page-header">
				<h2>
					<Button variant="link" onClick={ onBack } style={ { marginRight: 8 } }>
						{ '\u2190' } { __( 'Back to Inbox', 'ai-marketing-expert' ) }
					</Button>
					{ __( 'Conversation', 'ai-marketing-expert' ) }
					{ conversation.visitor_name && ` \u2014 ${ conversation.visitor_name }` }
				</h2>
				<div className="aime-page-header-actions">
					<ExtensionSlot
						name="chatbot.conversation.actions"
						isActive={ isActive }
						isTakeover={ isTakeover }
						takingOver={ takingOver }
						onExport={ handleExport }
						onTakeover={ handleTakeover }
					/>
					{ isActive && (
						<Button variant="secondary" isDestructive onClick={ handleClose }>
							{ __( 'Close Conversation', 'ai-marketing-expert' ) }
						</Button>
					) }
				</div>
			</div>

			{ ! hasProTakeover && (
				<div style={ { marginBottom: 14 } }>
					<ChatbotProPromo feature={ window.aimeData?.hasWooCommerce ? 'takeover-woo' : 'takeover-export' } />
				</div>
			) }

			<div className="aime-conv-layout">
				{ /* Left Column: Visitor & Session Metadata */ }
				<div className="aime-conv-sidebar">
					<Card title={ __( 'Visitor Details', 'ai-marketing-expert' ) } className="aime-conversation-info">
						<div className="aime-conv-meta-list">
							<div className="aime-conv-meta-item">
								<span className="aime-conv-meta-label">{ __( 'Visitor', 'ai-marketing-expert' ) }</span>
								<strong className="aime-conv-meta-value">
									{ conversation.visitor_name || __( 'Anonymous', 'ai-marketing-expert' ) }
								</strong>
							</div>
							<div className="aime-conv-meta-item">
								<span className="aime-conv-meta-label">{ __( 'Email', 'ai-marketing-expert' ) }</span>
								<span className="aime-conv-meta-value">{ conversation.visitor_email || '\u2014' }</span>
							</div>
							<div className="aime-conv-meta-item">
								<span className="aime-conv-meta-label">{ __( 'Status', 'ai-marketing-expert' ) }</span>
								<div>
									<span
										className="aime-status-badge"
										style={ {
											background:
												conversation.status === 'active'
													? '#16a34a'
													: conversation.status === 'human_takeover'
														? '#ea580c'
														: '#64748b',
										} }
									>
										{ isTakeover
											? __( 'Human Takeover', 'ai-marketing-expert' )
											: conversation.status === 'active'
												? __( 'Active (AI)', 'ai-marketing-expert' )
												: __( 'Closed', 'ai-marketing-expert' ) }
									</span>
								</div>
							</div>
							<div className="aime-conv-meta-item">
								<span className="aime-conv-meta-label">{ __( 'Chatbot', 'ai-marketing-expert' ) }</span>
								<span className="aime-conv-meta-value">{ conversation.bot_name || '\u2014' }</span>
							</div>
							<div className="aime-conv-meta-item">
								<span className="aime-conv-meta-label">{ __( 'Started', 'ai-marketing-expert' ) }</span>
								<span className="aime-conv-meta-value">{ conversation.created_at }</span>
							</div>
							{ conversation.page_url && (
								<div className="aime-conv-meta-item">
									<span className="aime-conv-meta-label">{ __( 'Page URL', 'ai-marketing-expert' ) }</span>
									<a
										href={ conversation.page_url }
										target="_blank"
										rel="noopener noreferrer"
										className="aime-conv-meta-link"
									>
										{ conversation.page_url }
									</a>
								</div>
							) }
						</div>
					</Card>

					{ hasProTakeover && isActive && (
						<Card className="aime-conv-takeover-card">
							<div className="aime-conv-takeover-card__head">
								<span
									className={ `aime-conv-live-dot${ isTakeover ? ' is-live' : '' }` }
									aria-hidden="true"
								/>
								<strong>
									{ isTakeover
										? __( 'Human Takeover Active', 'ai-marketing-expert' )
										: __( 'AI Assistant Active', 'ai-marketing-expert' ) }
								</strong>
							</div>
							<p className="aime-conv-takeover-card__desc">
								{ isTakeover
									? __( 'AI replies are paused. Your messages are sent directly to the visitor in real time.', 'ai-marketing-expert' )
									: __( 'Take over this chat to pause the AI and reply directly to the visitor as a human agent.', 'ai-marketing-expert' ) }
							</p>
							{ ! isTakeover && (
								<Button
									variant="primary"
									onClick={ handleTakeover }
									disabled={ takingOver }
									isBusy={ takingOver }
									style={ { width: '100%', justifyContent: 'center' } }
								>
									{ takingOver
										? __( 'Taking Over…', 'ai-marketing-expert' )
										: __( 'Take Over Conversation', 'ai-marketing-expert' ) }
								</Button>
							) }
						</Card>
					) }
				</div>

				{ /* Right Column: Frontend Widget-Style Chat Preview & Live Reply */ }
				<div className="aime-conv-stage">
					<div className="aime-conv-widget-header-note">
						<strong>{ __( 'Live Conversation View', 'ai-marketing-expert' ) }</strong>
						<span>{ __( 'Matches your frontend chatbot widget — auto-refreshes every 5s', 'ai-marketing-expert' ) }</span>
					</div>

					<div
						className="aime-preview-phone aime-conv-phone"
						style={ {
							background: pal.bg,
							color: pal.text,
							borderColor: pal.border,
							'--aime-conv-primary': primary,
							'--aime-conv-bg': pal.bg,
							'--aime-conv-text': pal.text,
							'--aime-conv-muted': pal.muted,
							'--aime-conv-border': pal.border,
							'--aime-conv-input-bg': pal.inputBg,
							'--aime-conv-field-bg': pal.fieldBg,
							'--aime-conv-field-border': pal.fieldBorder,
							'--aime-conv-placeholder': pal.placeholder,
							'--aime-conv-system-bg': pal.systemBg,
							'--aime-conv-system-text': pal.systemText,
						} }
					>
						{ /* Widget Header */ }
						<div
							className="aime-preview-win-head aime-conv-win-head"
							style={ {
								background: headerBg,
								color: headerText,
								borderBottom: themeKey === 'minimal' ? `1px solid ${ pal.border }` : 'none',
							} }
						>
							<div
								className="aime-preview-avatar"
								style={ {
									background: themeKey === 'minimal' ? primary : 'rgba(255,255,255,0.2)',
									color: '#fff',
								} }
							>
								<svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
									<path d="M12 2a2 2 0 012 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 017 7h1a1 1 0 011 1v3a1 1 0 01-1 1h-1v1a2 2 0 01-2 2H5a2 2 0 01-2-2v-1H2a1 1 0 01-1-1v-3a1 1 0 011-1h1a7 7 0 017-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 012-2z" />
								</svg>
							</div>
							<div className="aime-conv-win-title">
								<div className="aime-preview-bot-name">
									{ conversation.bot_name || __( 'Chat Assistant', 'ai-marketing-expert' ) }
								</div>
								<div className="aime-preview-bot-status">
									<span
										className="aime-conv-status-dot"
										style={ {
											background: isTakeover ? '#fbbf24' : conversation.status === 'active' ? '#4ade80' : '#cbd5e1',
										} }
									/>
									{ statusText }
								</div>
							</div>
							{ conversation.visitor_name && (
								<div
									className="aime-conv-visitor-pill"
									style={ {
										background: themeKey === 'minimal' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.18)',
										color: headerText,
									} }
								>
									{ conversation.visitor_name }
								</div>
							) }
						</div>

						{ /* Messages Thread (Frontend Widget Style) */ }
						<div
							ref={ threadRef }
							onScroll={ handleThreadScroll }
							className="aime-preview-messages aime-conv-messages"
						>
							{ messages.length === 0 ? (
								<div className="aime-conv-empty" style={ { color: pal.muted } }>
									{ __( 'No messages in this conversation yet.', 'ai-marketing-expert' ) }
								</div>
							) : (
								messages.map( ( msg, idx ) => {
									const isVisitor = msg.sender_type === 'visitor';
									const isSystem = msg.sender_type === 'system';
									const isAgent = msg.sender_type === 'agent';

									if ( isSystem ) {
										return (
											<div key={ msg.id } className="aime-conv-msg-system">
												<span>{ msg.content }</span>
											</div>
										);
									}

									return (
										<div key={ msg.id } className="aime-conv-msg-group">
											<div className={ `aime-conv-msg-row aime-conv-msg-row--${ isVisitor ? 'visitor' : 'bot' }` }>
												{ ! isVisitor && (
													<div
														className="aime-conv-msg-avatar"
														style={ {
															background: isAgent ? '#16a34a' : primary,
															color: '#ffffff',
														} }
														title={ isAgent ? __( 'Human Agent', 'ai-marketing-expert' ) : __( 'AI Bot', 'ai-marketing-expert' ) }
													>
														{ isAgent ? (
															<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
																<path d="M12 12c2.7 0 5-2.3 5-5s-2.3-5-5-5-5 2.3-5 5 2.3 5 5 5zm0 2c-3.3 0-10 1.7-10 5v3h20v-3c0-3.3-6.7-5-10-5z" />
															</svg>
														) : (
															<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true">
																<path d="M12 2a2 2 0 012 2c0 .74-.4 1.39-1 1.73V7h1a7 7 0 017 7h1a1 1 0 011 1v3a1 1 0 01-1 1h-1v1a2 2 0 01-2 2H5a2 2 0 01-2-2v-1H2a1 1 0 01-1-1v-3a1 1 0 011-1h1a7 7 0 017-7h1V5.73c-.6-.34-1-.99-1-1.73a2 2 0 012-2z" />
															</svg>
														) }
													</div>
												) }

												<div className={ `aime-conv-msg-col aime-conv-msg-col--${ isVisitor ? 'visitor' : 'bot' }` }>
													<div
														className={ `aime-preview-msg aime-conv-bubble aime-preview-msg--${ isVisitor ? 'visitor' : 'ai' }${ isAgent ? ' is-agent' : '' }` }
														style={
															isVisitor
																? { background: primary, color: '#ffffff' }
																: { background: pal.aiBg, color: pal.aiText }
														}
													>
														<div
															className="aime-message-content"
															/* eslint-disable-next-line react/no-danger */
															dangerouslySetInnerHTML={ { __html: sanitizeHtml( renderMarkdown( msg.content ) ) } }
														/>
													</div>

													<div className="aime-conv-msg-footer" style={ { color: pal.muted } }>
														<span className={ `aime-conv-sender-tag${ isAgent ? ' is-agent' : '' }` }>
															{ isVisitor
																? ( conversation.visitor_name || __( 'Visitor', 'ai-marketing-expert' ) )
																: isAgent
																	? __( 'Agent', 'ai-marketing-expert' )
																	: __( 'AI Bot', 'ai-marketing-expert' ) }
														</span>
														<span>{ formatMessageTime( msg.created_at ) }</span>
														{ isVisitor && conversation.bot_id && (
															<button
																type="button"
																className={ `aime-kb-train-btn aime-conv-kb-btn${ savedKbIds[ msg.id ] ? ' is-saved' : '' }` }
																onClick={ () => openKbDraft( msg, idx ) }
															>
																{ savedKbIds[ msg.id ]
																	? __( '✓ Added to KB', 'ai-marketing-expert' )
																	: __( '+ Add to KB', 'ai-marketing-expert' ) }
															</button>
														) }
													</div>
												</div>
											</div>

											{ kbDraft && kbDraft.msgId === msg.id && (
												<div className="aime-kb-quick-add">
													<div className="aime-kb-quick-add__title">{ __( 'Train Bot — Save Q&A to Knowledge Base', 'ai-marketing-expert' ) }</div>
													<TextControl
														label={ __( 'Visitor Question', 'ai-marketing-expert' ) }
														value={ kbDraft.question }
														onChange={ ( v ) => setKbDraft( ( prev ) => ( { ...prev, question: v } ) ) }
														__nextHasNoMarginBottom
													/>
													<TextareaControl
														label={ __( 'Ideal Bot Answer', 'ai-marketing-expert' ) }
														value={ kbDraft.answer }
														onChange={ ( v ) => setKbDraft( ( prev ) => ( { ...prev, answer: v } ) ) }
														rows={ 3 }
														placeholder={ __( 'Write the accurate answer your bot should give for this question…', 'ai-marketing-expert' ) }
													/>
													<div className="aime-kb-quick-add__actions">
														<Button variant="primary" onClick={ handleSaveToKb } isBusy={ savingKb } disabled={ savingKb }>
															{ savingKb ? __( 'Saving…', 'ai-marketing-expert' ) : __( 'Save to Knowledge Base', 'ai-marketing-expert' ) }
														</Button>
														<Button variant="secondary" onClick={ () => setKbDraft( null ) } disabled={ savingKb }>
															{ __( 'Cancel', 'ai-marketing-expert' ) }
														</Button>
													</div>
												</div>
											) }
										</div>
									);
								} )
							) }
							<div ref={ messagesEndRef } />
						</div>

						{ /* Widget Bottom Bar: Reply Input / Takeover Prompt / Closed State */ }
						{ isActive && hasProTakeover && (
							isTakeover ? (
								<form
									className="aime-preview-input aime-conv-input"
									style={ { borderTopColor: pal.border, background: pal.inputBg } }
									onSubmit={ handleSendReply }
								>
									<textarea
										ref={ replyInputRef }
										rows={ 1 }
										value={ reply }
										onChange={ ( e ) => setReply( e.target.value ) }
										onKeyDown={ handleReplyKeyDown }
										placeholder={ __( 'Type your reply as an agent… (Enter to send)', 'ai-marketing-expert' ) }
										disabled={ sending }
									/>
									<button
										type="submit"
										style={ { background: primary, color: '#ffffff' } }
										disabled={ sending || ! reply.trim() }
									>
										{ sending ? __( 'Sending…', 'ai-marketing-expert' ) : __( 'Send', 'ai-marketing-expert' ) }
									</button>
								</form>
							) : (
								<div
									className="aime-conv-takeover-bar"
									style={ { borderTopColor: pal.border, background: pal.inputBg, color: pal.text } }
								>
									<span>{ __( 'AI is replying automatically. Take over to chat live as an agent.', 'ai-marketing-expert' ) }</span>
									<button
										type="button"
										style={ { background: primary, color: '#ffffff' } }
										onClick={ handleTakeover }
										disabled={ takingOver }
									>
										{ takingOver ? __( 'Taking over…', 'ai-marketing-expert' ) : __( 'Take Over', 'ai-marketing-expert' ) }
									</button>
								</div>
							)
						) }

						{ conversation.status === 'closed' && (
							<div
								className="aime-conv-closed-bar"
								style={ { borderTopColor: pal.border, background: pal.inputBg, color: pal.muted } }
							>
								{ __( 'This conversation is closed.', 'ai-marketing-expert' ) }
							</div>
						) }
					</div>
				</div>
			</div>
		</div>
	);
};

export default ConversationView;

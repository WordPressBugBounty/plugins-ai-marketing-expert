/**
 * Conversation View - message thread with admin reply (human takeover).
 */

import { useState, useEffect, useCallback, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import { Button, TextControl, TextareaControl, Spinner } from '@aime/wp-components';
import useApi from '../../../../hooks/useApi';
import Card from '../../../common/Card';
import ExtensionSlot from '../../../common/ExtensionSlot';
import ChatbotProPromo from '../ChatbotProPromo';
import Loader from '../../../common/Loader';
import Notice from '../../../common/Notice';
import { toast } from '../../../common/Toast';
import { renderMarkdown } from '../../../../utils/renderMessage';
import sanitizeHtml from '../../../../utils/sanitizeHtml';

const SENDER_COLORS = {
	visitor: '#e3f2fd',
	ai: '#f3e5f5',
	bot: '#f3e5f5',
	agent: '#e8f5e9',
	system: '#fff3e0',
};

const SENDER_LABELS = {
	visitor: 'Visitor',
	ai: 'AI Bot',
	bot: 'AI Bot',
	agent: 'Agent',
	system: 'System',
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
			toast( __( 'You have taken over this conversation.', 'ai-marketing-expert' ) );
			fetchConversation();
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

	const handleSendReply = async () => {
		if ( ! reply.trim() ) return;
		setSending( true );
		try {
			await post( `/chatbot/conversations/${ id }/message`, { content: reply } );
			setReply( '' );
			fetchConversation();
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			setSending( false );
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

	return (
		<div className="aime-conversation-view">
			{ error && <Notice type="error" message={ error } dismissible onDismiss={ clearError } /> }

			<div className="aime-page-header">
				<h2>
					<Button variant="link" onClick={ onBack } style={ { marginRight: 8 } }>
						{ '\u2190' } { __( 'Back', 'ai-marketing-expert' ) }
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

			{ ! window.aimeSDK?.hasSlot?.( 'chatbot.conversation.actions' ) && (
				<div style={ { marginBottom: 14 } }>
					<ChatbotProPromo feature="takeover-export" />
				</div>
			) }

			{ /* Visitor info */ }
			<Card className="aime-conversation-info">
				<div className="aime-form-grid aime-form-grid-4">
					<div>
						<strong>{ __( 'Visitor', 'ai-marketing-expert' ) }</strong>
						<div>{ conversation.visitor_name || __( 'Anonymous', 'ai-marketing-expert' ) }</div>
					</div>
					<div>
						<strong>{ __( 'Email', 'ai-marketing-expert' ) }</strong>
						<div>{ conversation.visitor_email || '\u2014' }</div>
					</div>
					<div>
						<strong>{ __( 'Status', 'ai-marketing-expert' ) }</strong>
						<div>
							<span
								className="aime-status-badge"
								style={ { background: conversation.status === 'active' ? '#4caf50' : conversation.status === 'human_takeover' ? '#ff9800' : '#9e9e9e' } }
							>
								{ conversation.status === 'human_takeover' ? 'Human Takeover' : conversation.status }
							</span>
						</div>
					</div>
					<div>
						<strong>{ __( 'Started', 'ai-marketing-expert' ) }</strong>
						<div>{ conversation.created_at }</div>
					</div>
				</div>
			</Card>

			{ /* Messages thread */ }
			<Card title={ __( 'Messages', 'ai-marketing-expert' ) }>
				<div ref={ threadRef } onScroll={ handleThreadScroll } className="aime-messages-thread" style={ { maxHeight: 500, overflowY: 'auto', padding: '16px 0' } }>
					{ messages.length === 0 ? (
						<p className="aime-empty-msg">{ __( 'No messages in this conversation.', 'ai-marketing-expert' ) }</p>
					) : (
						messages.map( ( msg, idx ) => (
							<div key={ msg.id }>
								<div
									className={ `aime-message-bubble aime-message-${ msg.sender_type }` }
									style={ {
										background: SENDER_COLORS[ msg.sender_type ] || '#f5f5f5',
										padding: '12px 16px',
										borderRadius: 12,
										marginBottom: 8,
										maxWidth: '80%',
										marginLeft: msg.sender_type === 'visitor' ? 0 : 'auto',
										marginRight: msg.sender_type === 'visitor' ? 'auto' : 0,
									} }
								>
									<div style={ { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, fontSize: 11, color: '#666', marginBottom: 4 } }>
										<div>
											<strong>{ SENDER_LABELS[ msg.sender_type ] || msg.sender_type }</strong>
											<span style={ { marginLeft: 8 } }>{ msg.created_at }</span>
										</div>
										{ msg.sender_type === 'visitor' && conversation.bot_id && (
											<button
												type="button"
												className={ `aime-kb-train-btn${ savedKbIds[ msg.id ] ? ' is-saved' : '' }` }
												onClick={ () => openKbDraft( msg, idx ) }
											>
												{ savedKbIds[ msg.id ]
													? __( '✓ Added to KB', 'ai-marketing-expert' )
													: __( '+ Add to Knowledge Base', 'ai-marketing-expert' ) }
											</button>
										) }
									</div>
									<div
										className="aime-message-content"
										style={ { fontSize: 14, lineHeight: 1.5 } }
										/* eslint-disable-next-line react/no-danger */
										dangerouslySetInnerHTML={ { __html: sanitizeHtml( renderMarkdown( msg.content ) ) } }
									/>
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
						) )
					) }
					<div ref={ messagesEndRef } />
				</div>

				{ /* Admin reply input (requires Pro human takeover slot) */ }
				{ isActive && window.aimeSDK?.hasSlot?.( 'chatbot.conversation.actions' ) && (
					<div style={ { borderTop: '1px solid #e0e0e0', paddingTop: 16, marginTop: 16 } }>
						{ isTakeover ? (
							<div className="aime-reply-box">
								<TextareaControl
									label={ __( 'Reply as Agent', 'ai-marketing-expert' ) }
									value={ reply }
									onChange={ setReply }
									rows={ 3 }
									placeholder={ __( 'Type your message...', 'ai-marketing-expert' ) }
								/>
								<Button
									variant="primary"
									onClick={ handleSendReply }
									isBusy={ sending }
									disabled={ sending || ! reply.trim() }
								>
									{ sending
										? <><Spinner style={ { marginRight: 4 } } />{ __( 'Sending...', 'ai-marketing-expert' ) }</>
										: __( 'Send Reply', 'ai-marketing-expert' )
									}
								</Button>
							</div>
						) : (
							<Notice
								type="info"
								message={
									<span>
										{ __( 'Click ', 'ai-marketing-expert' ) }
										<button
											type="button"
											className="aime-notice-action-link"
											onClick={ handleTakeover }
											disabled={ takingOver }
											title={ __( 'Take over this conversation', 'ai-marketing-expert' ) }
										>
											{ takingOver ? __( 'Taking over...', 'ai-marketing-expert' ) : __( '"Take Over"', 'ai-marketing-expert' ) }
										</button>
										{ __( ' to reply to this conversation as an agent. The AI will stop responding.', 'ai-marketing-expert' ) }
									</span>
								}
							/>
						) }
					</div>
				) }

				{ conversation.status === 'closed' && (
					<Notice type="info" message={ __( 'This conversation is closed.', 'ai-marketing-expert' ) } />
				) }
			</Card>
		</div>
	);
};

export default ConversationView;

/**
 * Article Editor - core UX for AI-powered article generation and editing.
 */

import { useState, useEffect, useCallback, useRef } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	Button,
	TextControl,
	TextareaControl,
	SelectControl,
	TabPanel,
	Spinner,
	RangeControl,
	FormTokenField,
	CheckboxControl,
	ToggleControl,
	Panel,
	PanelBody,
} from '@aime/wp-components';
import { Icon, chevronLeft } from '@wordpress/icons';
import useApi from '../../../hooks/useApi';
import useSlowWarning from '../../../hooks/useSlowWarning';
import Card from '../../common/Card';
import ExtensionSlot from '../../common/ExtensionSlot';
import ContentProPromo from './ContentProPromo';
import LoadingBtn from '../../common/LoadingBtn';
import Loader from '../../common/Loader';
import { toast } from '../../common/Toast';
import { ARTICLE_STATUS_LABELS } from '../../../utils/constants';
import { consumePrefillData } from '../../../utils/seoContentBridge';

const TONES = [
	{ label: 'Professional', value: 'professional' },
	{ label: 'Casual', value: 'casual' },
	{ label: 'Friendly', value: 'friendly' },
	{ label: 'Authoritative', value: 'authoritative' },
	{ label: 'Humorous', value: 'humorous' },
	{ label: 'Formal', value: 'formal' },
	{ label: 'Conversational', value: 'conversational' },
];

const EXTENDED_TONES = [ 'humorous', 'formal', 'conversational' ];

const LANGUAGES = [
	{ label: 'English', value: 'en' },
	{ label: 'Bengali', value: 'bn' },
	{ label: 'Spanish', value: 'es' },
	{ label: 'French', value: 'fr' },
	{ label: 'German', value: 'de' },
	{ label: 'Hindi', value: 'hi' },
	{ label: 'Arabic', value: 'ar' },
	{ label: 'Portuguese', value: 'pt' },
	{ label: 'Chinese', value: 'zh' },
	{ label: 'Japanese', value: 'ja' },
	{ label: 'Korean', value: 'ko' },
	{ label: 'Russian', value: 'ru' },
	{ label: 'Italian', value: 'it' },
	{ label: 'Dutch', value: 'nl' },
	{ label: 'Turkish', value: 'tr' },
	{ label: 'Indonesian', value: 'id' },
	{ label: 'Vietnamese', value: 'vi' },
	{ label: 'Thai', value: 'th' },
	{ label: 'Polish', value: 'pl' },
	{ label: 'Swedish', value: 'sv' },
	{ label: 'Urdu', value: 'ur' },
	{ label: 'Malay', value: 'ms' },
];

const defaultArticle = {
	title: '',
	topic: '',
	keywords: [],
	tone: 'professional',
	language: 'en',
	word_count_target: 1000,
	content: '',
	excerpt: '',
	outline: '',
	meta_title: '',
	meta_description: '',
	categories: [],
	tags: [],
	featured_image_url: '',
	featured_image_id: 0,
	post_type: 'post',
	default_post_status: 'draft',
	brand_voice_id: '',
	serp_outline_context: '',
	include_table_of_contents: false,
	include_quick_answer: true,
	include_faq: true,
	scheduled_publish_at: '',
	preset_id: '',
	status: 'draft',
};

const toDateTimeLocalValue = ( value ) => ( value ? value.replace( ' ', 'T' ).slice( 0, 16 ) : '' );

/* Inline icons — emoji get swapped for remote twemoji images by wp-emoji. */
const ICON_CAMERA = (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
		<path d="M3 8h3l1.5-2h9L18 8h3v11H3z" />
		<circle cx="12" cy="13" r="3.5" />
	</svg>
);

const ICON_SPARKLE = (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
		<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9z" />
		<path d="M18 15l.9 2.1L21 18l-2.1.9L18 21l-.9-2.1L15 18l2.1-.9z" />
	</svg>
);

const ICON_UPLOAD = (
	<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
		<path d="M12 16V4" />
		<path d="M8 8l4-4 4 4" />
		<path d="M4 16v3a1 1 0 001 1h14a1 1 0 001-1v-3" />
	</svg>
);

const ArticleEditor = ( { id, onBack, onNavigate } ) => {
	const { get, post, put, del, loading } = useApi( { toastErrors: true } );
	const slowWarning = useSlowWarning();
	const toneOptions = TONES.map( ( tone ) => ( {
		...tone,
		label: tone.label,
	} ) );

	const aiConfigured = window.aimeData?.aiConfigured ?? false;
	const aiDisabledTitle = __( 'Please set up an AI provider API key in Settings first.', 'ai-marketing-expert' );

	// Validate required fields before saving.
	const validateSaveFields = () => {
		const e = {};
		if ( ! article.topic.trim() ) {
			e.topic = __( 'Topic / Subject is required.', 'ai-marketing-expert' );
		}
		setErrors( e );
		return Object.keys( e ).length === 0;
	};

	const [ article, setArticle ] = useState( { ...defaultArticle } );
	const [ presets, setPresets ] = useState( [] );
	const [ brandVoices, setBrandVoices ] = useState( [] );
	const [ versions, setVersions ] = useState( [] );
	const [ taxonomies, setTaxonomies ] = useState( { categories: [], tags: [], post_types: [] } );
	const [ vaultKeywords, setVaultKeywords ] = useState( [] );
	const [ generating, setGenerating ] = useState( false );
	const [ generatingOutline, setGeneratingOutline ] = useState( false );
	const [ generatingMeta, setGeneratingMeta ] = useState( false );
	const [ humanizing, setHumanizing ] = useState( false );
	const [ rewritingAction, setRewritingAction ] = useState( '' );
	const [ saving, setSaving ] = useState( false );
	const [ publishing, setPublishing ] = useState( false );
	const [ scheduling, setScheduling ] = useState( false );
	const [ showSchedule, setShowSchedule ] = useState( false );
	const [ scheduleValue, setScheduleValue ] = useState( '' );
	const [ loaded, setLoaded ] = useState( false );
	const [ seoResult, setSeoResult ] = useState( null );
	const [ activeTab, setActiveTab ] = useState( 'compose' );
	const [ generatingImage, setGeneratingImage ] = useState( false );
	const [ imageTab, setImageTab ] = useState( 'stock' );
	// null = not checked yet, true = provider key present, false = needs setup.
	const [ stockReady, setStockReady ] = useState( null );
	const [ imageProgress, setImageProgress ] = useState( '' );
	const [ imageError, setImageError ] = useState( '' );
	const [ stockQuery, setStockQuery ] = useState( '' );
	const [ stockResults, setStockResults ] = useState( [] );
	const [ stockSearching, setStockSearching ] = useState( false );
	const [ stockImporting, setStockImporting ] = useState( '' );
	const [ stockError, setStockError ] = useState( '' );
	const [ stockSearched, setStockSearched ] = useState( false );
	const [ generateError, setGenerateError ] = useState( '' );
	const [ errors, setErrors ] = useState( {} );
	const [ showThinkingHint, setShowThinkingHint ] = useState( true );
	const editorId = 'aime-tinymce-editor';

	// Consume 1-Click SEO -> Content Generator handoff if present.
	useEffect( () => {
		if ( id ) return;
		try {
			const raw = window.sessionStorage?.getItem( 'aime_content_bridge' );
			if ( ! raw ) return;
			window.sessionStorage.removeItem( 'aime_content_bridge' );
			const payload = JSON.parse( raw );
			if ( payload && ( payload.topic || payload.keywords ) ) {
				setArticle( ( prev ) => ( {
					...prev,
					topic: payload.topic || prev.topic,
					keywords: Array.isArray( payload.keywords ) ? payload.keywords : prev.keywords,
					serp_outline_context: payload.serp_outline_context || prev.serp_outline_context,
				} ) );
				toast( __( 'Pre-filled topic & keywords from SEO Analyzer!', 'ai-marketing-expert' ), 'success' );
			}
		} catch ( e ) {
			// ignore storage errors
		}
	}, [ id ] );
	const editorReady = useRef( false );
	const editorWrapRef = useRef( null );
	const contentRef = useRef( '' ); // tracks article.content for imperative syncing

	// Validate required fields before AI generation.
	const validateGenFields = () => {
		const e = {};
		if ( ! article.topic.trim() ) {
			e.topic = __( 'Topic / Subject is required.', 'ai-marketing-expert' );
		}
		if ( ! article.keywords || article.keywords.length === 0 ) {
			e.keywords = __( 'Add at least one keyword.', 'ai-marketing-expert' );
		}
		setErrors( e );
		return Object.keys( e ).length === 0;
	};

	// Load existing article, presets, taxonomies.
	useEffect( () => {
		const init = async () => {
			try {
				const hasPresets = !! window.aimeSDK?.hasSlot?.( 'content.page.presets' );
				const hasVoices = !! window.aimeSDK?.hasSlot?.( 'content.page.brand-voices' );
				const [ presetsRes, taxRes, voiceRes ] = await Promise.all( [
					hasPresets ? get( '/content/presets' ) : Promise.resolve( [] ),
					get( '/content/wp-taxonomies' ),
					hasVoices ? get( '/content/brand-voices' ) : Promise.resolve( { items: [] } ),
				] );
				setPresets( presetsRes || [] );
				setTaxonomies( taxRes || { categories: [], tags: [], post_types: [] } );
				setBrandVoices( voiceRes.items || [] );

				// Fetch keyword vault items for suggestions dropdown.
				try {
					const kwRes = await get( '/seo/keywords', { per_page: 200 } );
					const kwItems = ( kwRes.items || kwRes.data || [] ).map( ( kw ) => kw.keyword ).filter( Boolean );
					setVaultKeywords( kwItems );
				} catch ( e ) {
					// SEO module may not be active - silent.
				}

				if ( id ) {
					const res = await get( `/content/articles/${ id }` );
					if ( hasVoices ) {
						try {
							const versionRes = await get( `/content/articles/${ id }/versions` );
							setVersions( versionRes.items || [] );
						} catch ( e ) {}
					}
					setArticle( {
						...defaultArticle,
						...res,
						word_count_target: parseInt( res.word_count_target ) || defaultArticle.word_count_target,
						keywords: ( Array.isArray( res.keywords ) ? res.keywords : [] ).filter( ( k ) => typeof k === 'string' && k !== '' ),
						categories: ( Array.isArray( res.category_ids ) ? res.category_ids : [] ).map( Number ).filter( Boolean ),
						tags: ( Array.isArray( res.tag_ids ) ? res.tag_ids : [] ).filter( ( t ) => typeof t === 'string' && t !== '' ),
						featured_image_url: res.featured_image_url || '',
						featured_image_id: res.featured_image_id || 0,
						brand_voice_id: res.brand_voice_id || '',
						outline: typeof res.outline === 'object' ? JSON.stringify( res.outline, null, 2 ) : ( res.outline || '' ),
					} );
				} else {
					// Apply saved settings defaults for new articles.
					try {
						const settings = await get( '/content/settings' );
						if ( settings ) {
							setArticle( ( prev ) => ( {
								...prev,
								tone: settings.default_tone || prev.tone,
								language: settings.default_language || prev.language,
								word_count_target: parseInt( settings.default_word_count ) || prev.word_count_target,
								post_type: settings.default_post_type || prev.post_type,
								default_post_status: settings.default_post_status || prev.default_post_status,
								categories: settings.default_category_id ? [ Number( settings.default_category_id ) ] : prev.categories,
								brand_voice_id: ( voiceRes.items || [] ).find( ( voice ) => Number( voice.is_default ) === 1 )?.id || prev.brand_voice_id,
							} ) );
						}
					} catch ( e ) {
						// Use hardcoded defaults on failure.
					}

					// Apply SEO module prefill data (keyword vault, content calendar, topic map).
					const prefill = consumePrefillData();
					if ( prefill ) {
						setArticle( ( prev ) => ( {
							...prev,
							...( prefill.topic && { topic: prefill.topic } ),
							...( prefill.title && { title: prefill.title } ),
							...( prefill.keywords?.length && { keywords: prefill.keywords } ),
							...( prefill.outline && { outline: prefill.outline } ),
							...( prefill.word_count_target && { word_count_target: parseInt( prefill.word_count_target, 10 ) || prev.word_count_target } ),
							...( prefill.meta_title && { meta_title: prefill.meta_title } ),
							...( prefill.meta_description && { meta_description: prefill.meta_description } ),
							...( prefill.excerpt && { excerpt: prefill.excerpt } ),
						} ) );
					}
				}
			} catch ( e ) {
				// silent
			} finally {
				setLoaded( true );
			}
		};
		init();
	}, [ get, id ] );

	// TinyMCE lifecycle (init + cleanup in one effect)
	useEffect( () => {
		const wrap = editorWrapRef.current;
		if ( ! wrap || editorReady.current ) return;

		// Safety: remove any stale TinyMCE instance with the same ID.
		try {
			const api = window.wp?.oldEditor || window.wp?.editor;
			if ( api && window.tinymce?.get( editorId ) ) {
				api.remove( editorId );
			}
		} catch ( e ) { /* */ }
		wrap.innerHTML = '';

		// Create textarea imperatively so React doesn't track it.
		const ta = document.createElement( 'textarea' );
		ta.id = editorId;
		ta.className = 'wp-editor-area';
		ta.rows = 20;
		ta.value = contentRef.current || '';
		wrap.appendChild( ta );

		const api = window.wp?.oldEditor || window.wp?.editor;
		if ( api ) {
			api.initialize( editorId, {
				tinymce: {
					wpautop: true,
					plugins: 'charmap colorpicker hr lists media paste tabfocus textcolor wordpress wpautoresize wpeditimage wpemoji wpgallery wplink wptextpattern',
					toolbar1: 'formatselect | bold italic underline strikethrough | bullist numlist | blockquote hr | alignleft aligncenter alignright | link unlink | wp_adv',
					toolbar2: 'strikethrough hr forecolor pastetext removeformat charmap outdent indent undo redo wp_help',
					height: 400,
					statusbar: false,
					setup( editor ) {
						editor.on( 'change keyup', () => {
							const content = editor.getContent();
							contentRef.current = content;
							setField( 'content', content );
						} );
					},
				},
				quicktags: true,
				mediaButtons: true,
			} );
			editorReady.current = true;
		}

		return () => {
			const cleanApi = window.wp?.oldEditor || window.wp?.editor;
			if ( cleanApi && editorReady.current ) {
				try { cleanApi.remove( editorId ); } catch ( e ) { /* */ }
			}
			try {
				const inst = window.tinymce?.get( editorId );
				if ( inst ) inst.remove();
			} catch ( e ) { /* */ }
			editorReady.current = false;
			if ( wrap ) wrap.innerHTML = '';
		};
	}, [ loaded ] );

	// Keep contentRef in sync so the imperative textarea gets the right initial value.
	useEffect( () => {
		contentRef.current = article.content || '';
	}, [ article.content ] );

	useEffect( () => {
		setScheduleValue( toDateTimeLocalValue( article.scheduled_publish_at ) );
	}, [ article.scheduled_publish_at ] );

	// Sync React state -> TinyMCE when content changes externally (e.g. AI generation).
	useEffect( () => {
		if ( ! editorReady.current ) return;
		const tinymceInst = window.tinymce?.get( editorId );
		if ( tinymceInst && tinymceInst.getContent() !== article.content ) {
			tinymceInst.setContent( article.content || '' );
		}
	}, [ article.content ] );

	const setField = ( key, value ) => {
		setArticle( ( prev ) => ( { ...prev, [ key ]: value } ) );
	};

	// Save article
	const handleSave = async () => {
		if ( ! validateSaveFields() ) {
			toast( __( 'Please fill in all required fields before saving.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setSaving( true );
		try {
			// Parse outline back to object to prevent double-encoding on the server.
			let outlineParsed = article.outline || [];
			if ( typeof outlineParsed === 'string' ) {
				try { outlineParsed = JSON.parse( outlineParsed ); } catch ( e ) { outlineParsed = []; }
			}

			const payload = {
				...article,
				word_count_target: article.word_count_target,
				keywords: article.keywords,
				category_ids: ( article.categories || [] ).map( Number ),
				tag_ids: article.tags,
				outline: outlineParsed,
				featured_image_url: article.featured_image_url || '',
				featured_image_id: article.featured_image_id || 0,
			};
			delete payload.categories;
			delete payload.tags;
			delete payload.category_ids_raw;
			delete payload.tag_ids_raw;

			if ( id ) {
				await put( `/content/articles/${ id }`, payload );
				toast( __( 'Article saved.', 'ai-marketing-expert' ) );
				if ( window.aimeSDK?.hasSlot?.( 'content.page.brand-voices' ) ) {
					const versionRes = await get( `/content/articles/${ id }/versions` );
					setVersions( versionRes.items || [] );
				}
			} else {
				const res = await post( '/content/articles', payload );
				toast( __( 'Article created.', 'ai-marketing-expert' ) );
				if ( res?.id ) {
					onNavigate( 'edit-article', { id: res.id } );
				}
			}
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			setSaving( false );
		}
	};

	// Generate full article with AI
	const handleGenerate = async () => {
		if ( ! validateGenFields() ) {
			toast( __( 'Please fill in all required fields.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setGenerating( true );
		setGenerateError( '' );
		// Warn immediately — article generation can take up to 5 minutes.
		// The toast auto-hides after 10s (user can dismiss earlier with ×),
		// and slowWarning.start() below fires another reminder after 15s.
		toast(
			__( 'Article generation started. This may take up to 5 minutes depending on your AI model and word count. Please keep this page open.', 'ai-marketing-expert' ),
			'warning',
			10000
		);
		slowWarning.start();
		try {
			const payload = {
				topic: article.topic,
				keywords: article.keywords,
				tone: article.tone,
				word_count: article.word_count_target,
				language: article.language,
				outline: article.outline,
				serp_context: article.serp_outline_context,
				include_table_of_contents: !! article.include_table_of_contents,
				include_quick_answer: article.include_quick_answer !== false,
				include_faq: article.include_faq !== false,
				post_type: article.post_type || 'post',
				category_ids: ( article.categories || [] ).map( Number ),
				tag_ids: article.tags || [],
				brand_voice_id: article.brand_voice_id || 0,
				preset_id: article.preset_id || undefined,
			};
			const res = await post( '/content/generate', payload );
			if ( res?.id ) {
				// Article is auto-saved by the API. Navigate to edit it.
				if ( res.partial ) {
					// A provider ran out of capacity mid-article — say so instead
					// of claiming success on a short article.
					toast( res.message || __( 'Article saved, but it may be incomplete.', 'ai-marketing-expert' ), 'warning' );
				} else if ( res.continued > 0 ) {
					toast( res.message || __( 'Article generated successfully! Redirecting...', 'ai-marketing-expert' ), 'success' );
				} else {
					toast( __( 'Article generated successfully! Redirecting...', 'ai-marketing-expert' ) );
				}
				onNavigate( 'edit-article', { id: res.id } );
				return;
			}
			// Fallback: populate inline if no id returned.
			if ( res?.parsed ) {
				setField( 'title', res.parsed.title || article.title );
				setField( 'content', res.parsed.body || res.content || '' );
				setField( 'excerpt', res.parsed.excerpt || '' );
				if ( res.parsed.outline ) {
					setField( 'outline', JSON.stringify( res.parsed.outline, null, 2 ) );
				}
			} else if ( res?.content ) {
				setField( 'content', res.content );
			}
			toast( __( 'Article generated! Review and save.', 'ai-marketing-expert' ) );
		} catch ( e ) {
			const msg = e?.message || __( 'AI generation failed. Check your AI provider settings.', 'ai-marketing-expert' );
			setGenerateError( msg );
			toast( msg, 'error' );
		} finally {
			slowWarning.stop();
			setGenerating( false );
		}
	};

	// Search free stock photos (Pexels / Pixabay via plugin settings).
	// Stock search needs a Pexels/Pixabay key; check once so the tab can point
	// the user at Settings instead of failing on the first search.
	useEffect( () => {
		let cancelled = false;
		( async () => {
			try {
				const s = await get( '/content/settings' );
				if ( cancelled ) return;
				const provider = s?.stock_provider || 'pexels';
				setStockReady( provider === 'pixabay' ? !! s?.has_pixabay_key : !! s?.has_pexels_key );
			} catch ( e ) {
				if ( ! cancelled ) setStockReady( true ); // Don't block on a failed probe.
			}
		} )();
		return () => { cancelled = true; };
	}, [ get ] );

	const handleStockSearch = async ( queryOverride ) => {
		const q = ( queryOverride ?? stockQuery ?? '' ).trim() || article.topic || article.title || '';
		if ( ! q ) {
			setStockError( __( 'Enter a search term (or set a topic/title first).', 'ai-marketing-expert' ) );
			return;
		}
		setStockQuery( q );
		setStockSearching( true );
		setStockError( '' );
		try {
			const res = await get( '/content/stock-images/search', { query: q, per_page: 12 } );
			setStockResults( res?.images || [] );
			setStockSearched( true );
		} catch ( e ) {
			setStockResults( [] );
			setStockError( e?.message || __( 'Stock image search failed.', 'ai-marketing-expert' ) );
		} finally {
			setStockSearching( false );
		}
	};

	// Import a chosen stock photo into the media library and set as featured.
	const handleStockPick = async ( image ) => {
		setStockImporting( String( image.id ) );
		setStockError( '' );
		try {
			const res = await post( '/content/stock-images/import', {
				url: image.full,
				alt: image.alt || article.title || '',
				article_id: id || 0,
			} );
			if ( res?.attachment_id ) {
				setField( 'featured_image_url', res.url );
				setField( 'featured_image_id', res.attachment_id );
				toast( __( 'Featured image set from stock photo!', 'ai-marketing-expert' ) );
			}
		} catch ( e ) {
			const msg = e?.message || __( 'Image import failed.', 'ai-marketing-expert' );
			setStockError( msg );
			toast( msg, 'error' );
		} finally {
			setStockImporting( '' );
		}
	};

	// Humanize content (rewrite to sound natural)
	const handleInlineRewrite = async ( action ) => {
		if ( ! aiConfigured ) {
			toast( aiDisabledTitle, 'error' );
			return;
		}
		const inst = window.tinymce?.get( editorId );
		const selectedHtml = inst?.selection?.getContent( { format: 'html' } ) || '';
		const selectedText = inst?.selection?.getContent( { format: 'text' } )?.trim() || '';
		if ( ! inst || ! selectedText ) {
			toast( __( 'Highlight a paragraph or sentence inside the editor first, then click a rewrite action.', 'ai-marketing-expert' ), 'info' );
			return;
		}
		setRewritingAction( action );
		try {
			const res = await post( '/content/ai/rewrite', {
				text: selectedHtml || selectedText,
				action,
				tone: article.tone || 'professional',
				language: article.language || 'en',
			} );
			if ( res?.rewritten ) {
				inst.selection.setContent( res.rewritten );
				setField( 'content', inst.getContent() );
				toast( __( 'Selected section rewritten with AI!', 'ai-marketing-expert' ), 'success' );
			}
		} catch ( e ) {
			toast( e?.message || __( 'AI rewrite failed. Please try again.', 'ai-marketing-expert' ), 'error' );
		} finally {
			setRewritingAction( '' );
		}
	};

	const handleHumanize = async () => {
		const activeContent = ( editorReady.current && window.tinymce?.get( editorId )?.getContent() ) || article.content;
		if ( ! activeContent || ! activeContent.trim() ) {
			toast( __( 'Generate or write content first before humanizing.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setHumanizing( true );
		slowWarning.start();
		try {
			const instruction = 'Deeply humanize this content to sound completely natural, as if written by an experienced human writer. '
				  + 'CRITICAL RULES: 1) Preserve the ENTIRE article from the very beginning — keep all opening introductory paragraphs, lead-in text, and all sections. '
				  + '2) Do NOT delete or skip the introduction or any paragraphs before headings or images. '
				  + '3) Keep approximately the same word count — do NOT shorten or truncate the content. '
				  + '4) Keep the same HTML structure (h2, h3, p, ul, ol, li, strong, em, a tags). '
				  + '5) Copy all placeholder markers (like [[AIME_...]]) in their exact places. '
				  + '6) Vary sentence length, use natural transitions, and remove AI-like patterns. '
				  + '7) Preserve the original meaning and all key points. '
				  + 'Return ONLY the improved HTML content.';

			const res = await post( '/content/generate/improve', {
				content: activeContent,
				instruction,
				tone: article.tone || 'professional',
				article_id: id || undefined,
			} );
			if ( res?.content ) {
				setField( 'content', res.content );
				if ( editorReady.current ) {
					const inst = window.tinymce?.get( editorId );
					if ( inst ) {
						inst.setContent( res.content );
					}
				}
				if ( id && window.aimeSDK?.hasSlot?.( 'content.page.brand-voices' ) ) {
					get( `/content/articles/${ id }/versions` ).then( ( vRes ) => {
						if ( vRes?.items ) {
							setVersions( vRes.items );
						}
					} ).catch( () => {} );
				}
				toast( __( 'Content deeply humanized!', 'ai-marketing-expert' ), 'success' );
			}
		} catch ( e ) {
			toast( e?.message || __( 'Humanize failed. Please try again.', 'ai-marketing-expert' ), 'error' );
		} finally {
			slowWarning.stop();
			setHumanizing( false );
		}
	};

	// Generate outline
	const handleGenerateOutline = async () => {
		if ( ! validateGenFields() ) {
			toast( __( 'Please fill in all required fields.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setGeneratingOutline( true );
		slowWarning.start();
		try {
			const res = await post( '/content/generate/outline', {
				topic: article.topic,
				keywords: article.keywords,
				tone: article.tone,
				style: 'blog_post',
				serp_context: article.serp_outline_context,
			} );
			if ( res?.outline ) {
				setField( 'outline', JSON.stringify( res.outline, null, 2 ) );
				if ( res.outline.title && ! article.title ) {
					setField( 'title', res.outline.title );
				}
			}
			toast( __( 'Outline generated!', 'ai-marketing-expert' ) );
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			slowWarning.stop();
			setGeneratingOutline( false );
		}
	};

	// Generate meta
	const handleGenerateMeta = async () => {
		if ( ! article.content ) {
			toast( __( 'Generate or write content first.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setGeneratingMeta( true );
		slowWarning.start();
		try {
			const res = await post( '/content/generate/meta', {
				title: article.title,
				content: article.content,
				keywords: article.keywords,
			} );
			if ( res?.meta ) {
				setField( 'meta_title', res.meta.meta_title || '' );
				setField( 'meta_description', res.meta.meta_description || '' );
			}
			toast( __( 'Meta generated!', 'ai-marketing-expert' ) );
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			slowWarning.stop();
			setGeneratingMeta( false );
		}
	};

	// SEO optimize
	const handleSeoOptimize = async () => {
		slowWarning.start();
		try {
			const res = await post( '/content/generate/seo-optimize', {
				content: article.content,
				keywords: article.keywords,
				title: article.title,
				article_id: id || undefined,
			} );
			if ( res?.analysis ) {
				setSeoResult( res.analysis );
				if ( res.analysis.seo_score !== undefined ) {
					setField( 'seo_score', res.analysis.seo_score );
				}
				if ( res.analysis.readability_score !== undefined ) {
					setField( 'readability_score', res.analysis.readability_score );
				}
			}
			toast( __( 'SEO analysis complete!', 'ai-marketing-expert' ) );
		} catch ( e ) {
			toast( e.message, 'error' );
		} finally {
			slowWarning.stop();
		}
	};

	// Publish to WordPress
	const handlePublish = async ( postStatus = article.default_post_status || 'draft' ) => {
		if ( ! validateSaveFields() ) {
			toast( __( 'Please fill in all required fields before publishing.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		setPublishing( postStatus );
		try {
			// Always save latest edits before publishing (both new AND existing articles!).
			let articleId = id;
			let outlineParsed = article.outline || [];
			if ( typeof outlineParsed === 'string' ) {
				try { outlineParsed = JSON.parse( outlineParsed ); } catch ( e ) { outlineParsed = []; }
			}
			const payload = {
				...article,
				word_count_target: article.word_count_target,
				keywords: article.keywords,
				category_ids: ( article.categories || [] ).map( Number ),
				tag_ids: article.tags,
				outline: outlineParsed,
				featured_image_url: article.featured_image_url || '',
				featured_image_id: article.featured_image_id || 0,
			};
			delete payload.categories;
			delete payload.tags;
			if ( ! articleId ) {
				const saved = await post( '/content/articles', payload );
				if ( saved?.id ) {
					articleId = saved.id;
					onNavigate( 'edit-article', { id: saved.id } );
				} else {
					toast( __( 'Could not save article before publishing.', 'ai-marketing-expert' ), 'error' );
					return;
				}
			} else {
				await put( `/content/articles/${ articleId }`, payload );
			}
			const res = await post( `/content/articles/${ articleId }/publish`, { post_status: postStatus } );
			const successMessages = {
				draft: __( 'Saved as draft in WordPress!', 'ai-marketing-expert' ),
				publish: __( 'Published to WordPress!', 'ai-marketing-expert' ),
				pending: __( 'Submitted for review in WordPress!', 'ai-marketing-expert' ),
				private: __( 'Saved as private in WordPress!', 'ai-marketing-expert' ),
			};
			toast( successMessages[ postStatus ] || __( 'Sent to WordPress!', 'ai-marketing-expert' ), 'success' );
			if ( res?.edit_url ) {
				setField( 'wp_edit_url', res.edit_url );
			}
			if ( res?.view_url ) {
				setField( 'view_url', res.view_url );
			}
			if ( res?.wp_post_id ) {
				setField( 'wp_post_id', res.wp_post_id );
			}
			if ( res?.status ) {
				setField( 'status', res.status );
			}
		} catch ( e ) {
			toast( e.message || __( 'Publishing failed.', 'ai-marketing-expert' ), 'error' );
		} finally {
			setPublishing( false );
		}
	};

	const handleSchedulePublish = async () => {
		if ( ! validateSaveFields() ) {
			toast( __( 'Please fill in all required fields before scheduling.', 'ai-marketing-expert' ), 'error' );
			return;
		}
		if ( ! scheduleValue ) {
			toast( __( 'Select a publish date and time.', 'ai-marketing-expert' ), 'error' );
			return;
		}

		setScheduling( true );
		try {
			let articleId = id;
			if ( ! articleId ) {
				let outlineParsed = article.outline || [];
				if ( typeof outlineParsed === 'string' ) {
					try { outlineParsed = JSON.parse( outlineParsed ); } catch ( e ) { outlineParsed = []; }
				}
				const payload = {
					...article,
					word_count_target: article.word_count_target,
					keywords: article.keywords,
					category_ids: ( article.categories || [] ).map( Number ),
					tag_ids: article.tags,
					outline: outlineParsed,
					featured_image_url: article.featured_image_url || '',
					featured_image_id: article.featured_image_id || 0,
					scheduled_publish_at: scheduleValue,
				};
				delete payload.categories;
				delete payload.tags;
				const saved = await post( '/content/articles', payload );
				if ( saved?.id ) {
					articleId = saved.id;
					onNavigate( 'edit-article', { id: saved.id } );
				} else {
					toast( __( 'Could not save article before scheduling.', 'ai-marketing-expert' ), 'error' );
					return;
				}
			}

			const res = await post( `/content/articles/${ articleId }/schedule`, {
				scheduled_publish_at: scheduleValue,
			} );
			setField( 'status', res?.status || 'scheduled' );
			setField( 'scheduled_publish_at', res?.scheduled_publish_at || scheduleValue.replace( 'T', ' ' ) + ':00' );
			setShowSchedule( false );
			toast( __( 'Article scheduled in WordPress.', 'ai-marketing-expert' ), 'success' );
		} catch ( e ) {
			toast( e.message || __( 'Scheduling failed.', 'ai-marketing-expert' ), 'error' );
		} finally {
			setScheduling( false );
		}
	};

	if ( ! loaded ) {
		return <Loader variant="form" text={ __( 'Loading editor...', 'ai-marketing-expert' ) } />;
	}

	const presetOptions = [
		{ label: __( '\u2014 No preset \u2014', 'ai-marketing-expert' ), value: '' },
		...presets.map( ( p ) => ( { label: p.name, value: String( p.id ) } ) ),
	];

	const categoryOptions = ( taxonomies.categories || [] ).map( ( c ) => ( {
		label: c.name,
		value: c.id,
	} ) );

	const postTypeOptions = ( taxonomies.post_types || [] ).map( ( pt ) => ( {
		label: pt.label,
		value: pt.name,
	} ) );

	const postStatusLabels = {
		draft: __( 'Save to WP (Draft)', 'ai-marketing-expert' ),
		publish: __( 'Publish to WP', 'ai-marketing-expert' ),
		pending: __( 'Submit for Review', 'ai-marketing-expert' ),
		private: __( 'Save to WP (Private)', 'ai-marketing-expert' ),
	};
	const brandVoiceOptions = [
		{ label: __( 'Default / None', 'ai-marketing-expert' ), value: '' },
		...brandVoices.map( ( voice ) => ( { label: voice.name, value: String( voice.id ) } ) ),
	];

	const restoreVersion = async ( versionId ) => {
		if ( ! window.confirm( __( 'Restore this version? Current content will be snapshotted first.', 'ai-marketing-expert' ) ) ) return;
		try {
			await post( `/content/articles/${ id }/versions/${ versionId }/restore` );
			toast( __( 'Version restored. Reloading article...', 'ai-marketing-expert' ) );
			window.location.reload();
		} catch ( e ) {
			toast( e.message, 'error' );
		}
	};

	return (
		<div className="aime-article-editor">
			{ /* Header */ }
			<div className="aime-page-header">
				<div className="aime-header-left">
					<Button variant="tertiary" onClick={ onBack } icon={ chevronLeft }>
						{ __( 'Back', 'ai-marketing-expert' ) }
					</Button>
					<h2>{ id ? __( 'Edit Article', 'ai-marketing-expert' ) : __( 'New Article', 'ai-marketing-expert' ) }</h2>
					{ article.status && (
						<span className="aime-status-badge" style={ { marginLeft: 8 } }>
							{ ARTICLE_STATUS_LABELS[ article.status ] || article.status }
						</span>
					) }
				</div>
				<div className="aime-page-header-actions">
					{ article.status === 'published' && article.view_url && (
						<Button
							variant="secondary"
							href={ article.view_url }
							target="_blank"
							rel="noreferrer"
						>
							{ __( 'View Post ↗', 'ai-marketing-expert' ) }
						</Button>
					) }
					{ showSchedule && (
						<div className="aime-schedule-inline">
							<TextControl
								type="datetime-local"
								value={ scheduleValue }
								onChange={ setScheduleValue }
								__nextHasNoMarginBottom
							/>
							<Button variant="primary" onClick={ handleSchedulePublish } isBusy={ scheduling } disabled={ scheduling || saving || !! publishing }>
								{ scheduling ? __( 'Scheduling...', 'ai-marketing-expert' ) : __( 'Confirm Schedule', 'ai-marketing-expert' ) }
							</Button>
						</div>
					) }
					<Button variant="secondary" onClick={ () => setShowSchedule( ( value ) => ! value ) } disabled={ scheduling || saving || !! publishing }>
						{ __( 'Schedule Publish', 'ai-marketing-expert' ) }
					</Button>
					<Button variant="secondary" onClick={ handleSave } isBusy={ saving }>
						{ saving ? __( 'Saving...', 'ai-marketing-expert' ) : __( 'Save', 'ai-marketing-expert' ) }
					</Button>
					<Button
						variant="secondary"
						onClick={ () => handlePublish( 'draft' ) }
						disabled={ !! publishing || saving }
					>
						{ publishing === 'draft'
							? <><Spinner style={ { marginRight: 4 } } />{ __( 'Saving Draft...', 'ai-marketing-expert' ) }</>
							: __( 'Save to WP (Draft)', 'ai-marketing-expert' )
						}
					</Button>
					<Button
						variant="primary"
						onClick={ () => handlePublish( 'publish' ) }
						disabled={ !! publishing || saving }
					>
						{ publishing === 'publish'
							? <><Spinner style={ { marginRight: 4 } } />{ article.status === 'published' ? __( 'Updating...', 'ai-marketing-expert' ) : __( 'Publishing...', 'ai-marketing-expert' ) }</>
							: ( article.status === 'published' ? __( 'Update on WP', 'ai-marketing-expert' ) : __( 'Publish to WP', 'ai-marketing-expert' ) )
						}
					</Button>
				</div>
			</div>

			<div className="aime-content-editor-grid">
				{ /* Left - main editor area */ }
				<div className="aime-content-editor-main">
					{ /* Topic & generation controls */ }
					<Card title={ __( 'AI Generation', 'ai-marketing-expert' ) }>
						<div className={ `aime-form-field${ errors.topic ? ' has-error' : '' }` }>
							<TextControl
								label={ __( 'Topic / Subject', 'ai-marketing-expert' ) + ' *' }
								value={ article.topic }
								onChange={ ( v ) => { setField( 'topic', v ); if ( errors.topic ) setErrors( ( prev ) => ( { ...prev, topic: '' } ) ); } }
								placeholder={ __( 'e.g., Best SEO practices for 2025', 'ai-marketing-expert' ) }
							/>
							{ errors.topic && <span className="aime-field-error">{ errors.topic }</span> }
						</div>

						<div className={ `aime-form-field${ errors.keywords ? ' has-error' : '' }` }>
							<FormTokenField
								label={ __( 'Target Keywords', 'ai-marketing-expert' ) + ' *' }
								value={ article.keywords }
								suggestions={ vaultKeywords.filter( ( kw ) => ! article.keywords.includes( kw ) ) }
								onChange={ ( tokens ) => { setField( 'keywords', tokens ); if ( errors.keywords ) setErrors( ( prev ) => ( { ...prev, keywords: '' } ) ); } }
								placeholder={ __( 'Search keyword vault or add custom...', 'ai-marketing-expert' ) }
								__experimentalExpandOnFocus
							/>
							{ errors.keywords && <span className="aime-field-error">{ errors.keywords }</span> }
						</div>

						<div className="aime-gen-controls">
							<SelectControl
								label={ __( 'Tone', 'ai-marketing-expert' ) }
								value={ article.tone }
								options={ toneOptions }
								onChange={ ( v ) => setField( 'tone', v ) }
							/>
							<SelectControl
								label={ __( 'Language', 'ai-marketing-expert' ) }
								value={ article.language }
								options={ LANGUAGES }
								onChange={ ( v ) => setField( 'language', v ) }
							/>
							<RangeControl
								label={ __( 'Word Count Target', 'ai-marketing-expert' ) }
								value={ article.word_count_target }
								onChange={ ( v ) => setField( 'word_count_target', v ) }
								min={ 300 }
								max={ 5000 }
								step={ 100 }
								withInputField
							/>
							{ window.aimeSDK?.hasSlot?.( 'content.page.presets' ) && (
								<SelectControl
									label={ __( 'Preset', 'ai-marketing-expert' ) }
									value={ String( article.preset_id || '' ) }
									options={ presetOptions }
									onChange={ ( v ) => setField( 'preset_id', v ) }
								/>
							) }
							{ window.aimeSDK?.hasSlot?.( 'content.page.brand-voices' ) && (
								<SelectControl
									label={ __( 'Brand Voice', 'ai-marketing-expert' ) }
									value={ String( article.brand_voice_id || '' ) }
									options={ brandVoiceOptions }
									onChange={ ( v ) => setField( 'brand_voice_id', v ) }
								/>
							) }
						</div>

						<div className="aime-structure-toggles">
							<ToggleControl
								label={ __( 'Table of Contents', 'ai-marketing-expert' ) }
								help={ __( 'Add a linked table of contents before the first main section.', 'ai-marketing-expert' ) }
								checked={ !! article.include_table_of_contents }
								onChange={ ( value ) => setField( 'include_table_of_contents', value ) }
							/>
							<ToggleControl
								label={ __( 'Quick Answer Box (GEO)', 'ai-marketing-expert' ) }
								help={ __( 'Add direct-answer key takeaways callout for Generative Engine Optimization.', 'ai-marketing-expert' ) }
								checked={ article.include_quick_answer !== false }
								onChange={ ( value ) => setField( 'include_quick_answer', value ) }
							/>
							<ToggleControl
								label={ __( 'FAQ Section (AEO)', 'ai-marketing-expert' ) }
								help={ __( 'Include structured Q&As for Answer Engine Optimization.', 'ai-marketing-expert' ) }
								checked={ article.include_faq !== false }
								onChange={ ( value ) => setField( 'include_faq', value ) }
							/>
						</div>

						<TextareaControl
							label={ __( 'SERP / Brief Context for Outline', 'ai-marketing-expert' ) }
							help={ __( 'Optional: paste SEO brief notes, SERP questions, competitor gaps, or search intent. This is sent to outline/article generation.', 'ai-marketing-expert' ) }
							value={ article.serp_outline_context || '' }
							onChange={ ( v ) => setField( 'serp_outline_context', v ) }
							rows={ 3 }
						/>

						<div className="aime-gen-actions">
							{ generatingOutline ? (
								<LoadingBtn>{ __( 'Generating...', 'ai-marketing-expert' ) }</LoadingBtn>
							) : (
								<Button
									variant="secondary"
									onClick={ handleGenerateOutline }
									disabled={ ! aiConfigured || generating }
									title={ ! aiConfigured ? aiDisabledTitle : undefined }
								>
									{ __( 'Generate Outline', 'ai-marketing-expert' ) }
								</Button>
							) }
							{ generating ? (
								<LoadingBtn primary>{ __( 'Generating Article...', 'ai-marketing-expert' ) }</LoadingBtn>
							) : (
								<Button
									variant="primary"
									onClick={ handleGenerate }
									disabled={ ! aiConfigured || generatingOutline }
									className="aime-btn-generate"
									title={ ! aiConfigured ? aiDisabledTitle : undefined }
								>
									{ __( 'Generate Full Article', 'ai-marketing-expert' ) }
								</Button>
							) }
					</div>
					{ generateError && (
						<p className="aime-field-error aime-gen-error">{ generateError }</p>
					) }
						{ ! aiConfigured && (
							<p className="aime-ai-notice">
								{ __( '\u26A0 AI features are disabled. Please configure an AI provider API key in', 'ai-marketing-expert' ) }{ ' ' }
								<a href={ `${ window.aimeData?.adminUrl || '/wp-admin/' }admin.php?page=ai-marketing-expert-ai-providers` }>
									{ __( 'Settings', 'ai-marketing-expert' ) }
								</a>.
							</p>
						) }
						<p className="aime-ai-quality-hint">
							{ __( '\u2139 Content length and quality depend on your AI model. Larger models produce more accurate word counts and higher-quality content.', 'ai-marketing-expert' ) }
						</p>
					</Card>

					{ /* Outline preview */ }
					{ article.outline && article.outline !== '[]' && article.outline !== '{}' && article.outline.trim() !== '' && ( () => {
						let items = null;
						try {
							const parsed = JSON.parse( article.outline );
							if ( Array.isArray( parsed ) && parsed.length > 0 ) {
								items = parsed;
							} else if ( typeof parsed === 'object' && Object.keys( parsed ).length === 0 ) {
								return null;
							}
						} catch {} // not valid JSON

						if ( items ) {
							return (
								<Card title={ __( 'Outline', 'ai-marketing-expert' ) }>
									<ul className="aime-outline-list">
										{ items.map( ( item, i ) => {
											const heading = item.heading || item.title || item.text || item.name || item.section || item.section_title || '';
											const rawLevel = String( item.level || 'h2' ).replace( /^h/i, '' );
											const levelNum = parseInt( rawLevel, 10 );
											const level = ( levelNum >= 1 && levelNum <= 6 ) ? levelNum : 2;
											const indent = Math.max( 0, level - 2 );
											if ( ! heading ) return null;
											return (
												<li key={ i } style={ { paddingLeft: `${ indent * 20 }px` } }>
													<span className="aime-outline-level">H{ level }</span>
													<span className="aime-outline-heading">{ heading }</span>
												</li>
											);
										} ) }
									</ul>
								</Card>
							);
						}

						// Fallback: show raw text if not parseable as array.
						return (
							<Card title={ __( 'Outline', 'ai-marketing-expert' ) }>
								<pre className="aime-outline-preview">{ article.outline }</pre>
							</Card>
						);
					} )() }

					{ /* Title */ }
					<Card>
						<TextControl
							label={ __( 'Article Title', 'ai-marketing-expert' ) }
							value={ article.title }
							onChange={ ( v ) => setField( 'title', v ) }
							placeholder={ __( 'Enter article title...', 'ai-marketing-expert' ) }
							className="aime-title-input"
						/>
						{ ! article.title && (
							<p className="aime-field-hint">{ __( 'A title will be auto-generated by AI, or you can type one manually.', 'ai-marketing-expert' ) }</p>
						) }
					</Card>

					{ /* Content */ }
					<Card title={ __( 'Content', 'ai-marketing-expert' ) }>
						{ generating && (
							<div className="aime-generating-overlay">
								<Spinner />
								<p>{ __( 'AI is writing your article...', 'ai-marketing-expert' ) }</p>
							</div>
						) }
						{ ! generating && (
							<div className="aime-inline-rewrite-bar" role="toolbar" aria-label={ __( 'AI Quick Rewrite', 'ai-marketing-expert' ) }>
								<span className="aime-inline-rewrite-bar__label">{ __( 'AI Selection Rewrite:', 'ai-marketing-expert' ) }</span>
								{ [
									{ key: 'expand',  label: __( 'Expand', 'ai-marketing-expert' ) },
									{ key: 'shorten', label: __( 'Shorten', 'ai-marketing-expert' ) },
									{ key: 'clarity', label: __( 'Improve Clarity', 'ai-marketing-expert' ) },
									{ key: 'example', label: __( 'Add Example', 'ai-marketing-expert' ) },
									{ key: 'tone',    label: __( 'Match Tone', 'ai-marketing-expert' ) },
								].map( ( act ) => (
									<button
										key={ act.key }
										type="button"
										className="aime-inline-rewrite-btn"
										disabled={ !! rewritingAction || ! aiConfigured }
										title={ ! aiConfigured ? aiDisabledTitle : __( 'Highlight text in the editor, then click', 'ai-marketing-expert' ) }
										onClick={ () => handleInlineRewrite( act.key ) }
									>
										{ rewritingAction === act.key ? __( 'Rewriting…', 'ai-marketing-expert' ) : act.label }
									</button>
								) ) }
							</div>
						) }
						<div className="aime-tinymce-wrap" ref={ editorWrapRef } style={ generating ? { display: 'none' } : undefined } />
						{ article.content && (
							<div className="aime-content-stats">
								<span>{ __( 'Words:', 'ai-marketing-expert' ) } { article.content.replace( /<[^>]*>/g, ' ' ).split( /\s+/ ).filter( Boolean ).length }</span>
								<span>{ __( 'Characters:', 'ai-marketing-expert' ) } { article.content.replace( /<[^>]*>/g, '' ).length }</span>
							</div>
						) }
						{ article.content && (
							<ExtensionSlot
								name="content.editor.humanize"
								humanizing={ humanizing }
								generating={ generating }
								aiConfigured={ aiConfigured }
								aiDisabledTitle={ aiDisabledTitle }
								onHumanize={ handleHumanize }
								fallback={ <ContentProPromo feature="humanize" inline /> }
							/>
						) }
						{ article.content && showThinkingHint && (
							<div className="aime-ai-thinking-hint" role="status">
								<span className="aime-ai-thinking-hint__icon" aria-hidden="true">{ '💡' }</span>
								<div className="aime-ai-thinking-hint__body">
									<strong>{ __( 'Auto-cleaned model reasoning', 'ai-marketing-expert' ) }</strong>
									<p>
										{ __( 'Some AI models emit internal reasoning before the actual article. The plugin automatically stripped it from this output.', 'ai-marketing-expert' ) }
									</p>
									<p className="aime-ai-thinking-hint__models">
										<a href={ `${ window.aimeData?.adminUrl || '/wp-admin/' }admin.php?page=ai-marketing-expert-ai-providers` }>
											{ __( 'Change AI provider →', 'ai-marketing-expert' ) }
										</a>
									</p>
								</div>
								<button
									type="button"
									className="aime-ai-thinking-hint__dismiss"
									onClick={ () => setShowThinkingHint( false ) }
									aria-label={ __( 'Dismiss', 'ai-marketing-expert' ) }
								>
									{ '×' }
								</button>
							</div>
						) }
					</Card>

					{ /* Excerpt */ }
					<Card>
						<TextareaControl
							label={ __( 'Excerpt', 'ai-marketing-expert' ) }
							value={ article.excerpt || '' }
							onChange={ ( v ) => setField( 'excerpt', v ) }
							rows={ 3 }
							placeholder={ __( 'Short summary (auto-generated with article)', 'ai-marketing-expert' ) }
						/>
					</Card>
				</div>

				{ /* Right - sidebar panels */ }
				<div className="aime-content-editor-side">
					{ /* SEO & Meta */ }
					<Card title={ __( 'SEO & Meta', 'ai-marketing-expert' ) }>
						<TextControl
							label={ __( 'Meta Title', 'ai-marketing-expert' ) }
							value={ article.meta_title || '' }
							onChange={ ( v ) => setField( 'meta_title', v ) }
							placeholder={ __( 'SEO title (max 60 chars)', 'ai-marketing-expert' ) }
						/>
						<span className="aime-char-count">
							{ ( article.meta_title || '' ).length } / 60
						</span>

						<TextareaControl
							label={ __( 'Meta Description', 'ai-marketing-expert' ) }
							value={ article.meta_description || '' }
							onChange={ ( v ) => setField( 'meta_description', v ) }
							rows={ 3 }
							placeholder={ __( 'Meta description (max 160 chars)', 'ai-marketing-expert' ) }
						/>
						<span className="aime-char-count">
							{ ( article.meta_description || '' ).length } / 160
						</span>

						<div className="aime-seo-actions">
							{ generatingMeta ? (
								<LoadingBtn>{ __( 'Generating Meta...', 'ai-marketing-expert' ) }</LoadingBtn>
							) : (
								<Button variant="secondary" onClick={ handleGenerateMeta } disabled={ ! aiConfigured } title={ ! aiConfigured ? aiDisabledTitle : undefined }>
									{ __( 'AI Generate Meta', 'ai-marketing-expert' ) }
								</Button>
							) }
							<Button variant="link" onClick={ handleSeoOptimize } disabled={ ! aiConfigured } title={ ! aiConfigured ? aiDisabledTitle : undefined }>
								{ __( 'SEO Analysis', 'ai-marketing-expert' ) }
							</Button>
						</div>
						{ ! aiConfigured && (
							<p className="aime-ai-notice">
								{ __( '\u26A0 Configure an AI provider key in Settings to enable AI features.', 'ai-marketing-expert' ) }
							</p>
						) }

						{ /* SEO scores */ }
						{ ( article.seo_score !== undefined && article.seo_score !== null && article.seo_score !== '' ) ? (
							<div className="aime-scores">
								<div className="aime-score-item">
									<span>{ __( 'SEO Score', 'ai-marketing-expert' ) }</span>
									<strong>{ Number( article.seo_score ) || 0 }/100</strong>
								</div>
								<div className="aime-score-item">
									<span>{ __( 'Readability', 'ai-marketing-expert' ) }</span>
									<strong>{ Number( article.readability_score ) || 0 }/100</strong>
								</div>
							</div>
						) : null }

						{ /* SEO analysis result */ }
						{ seoResult && (
							<div className="aime-seo-result">
								<h4>{ __( 'SEO Analysis', 'ai-marketing-expert' ) }</h4>
								{ seoResult.issues?.map( ( issue, i ) => (
									<div key={ i } className={ `aime-seo-issue aime-seo-${ issue.severity }` }>
										<strong>{ issue.severity }:</strong> { issue.message }
										{ issue.suggestion && <p className="aime-seo-suggestion">{ issue.suggestion }</p> }
									</div>
								) ) }
								{ seoResult.content_suggestions?.map( ( s, i ) => (
									<p key={ i } className="aime-seo-suggestion">\u2022 { s }</p>
								) ) }
							</div>
						) }
					</Card>

					{ /* Taxonomy */ }
					<Card title={ __( 'WordPress Settings', 'ai-marketing-expert' ) }>
						<SelectControl
							label={ __( 'Post Type', 'ai-marketing-expert' ) }
							value={ article.post_type || 'post' }
							options={ postTypeOptions.length ? postTypeOptions : [ { label: 'Post', value: 'post' } ] }
							onChange={ ( v ) => {
								setField( 'post_type', v );
								if ( v !== 'post' ) {
									setField( 'categories', [] );
									setField( 'tags', [] );
								}
							} }
						/>

						{ ( article.post_type || 'post' ) === 'post' && categoryOptions.length > 0 && (
							<div className="aime-categories-field">
								<label>{ __( 'Categories', 'ai-marketing-expert' ) }</label>
								<div className="aime-checkbox-list">
									{ categoryOptions.map( ( cat ) => (
										<CheckboxControl
											key={ cat.value }
											label={ cat.label }
											checked={ ( article.categories || [] ).includes( Number( cat.value ) ) }
											onChange={ ( checked ) => {
												const numVal = Number( cat.value );
												const cats = ( article.categories || [] ).map( Number );
												if ( checked ) {
													if ( ! cats.includes( numVal ) ) {
														setField( 'categories', [ ...cats, numVal ] );
													}
												} else {
													setField( 'categories', cats.filter( ( c ) => c !== numVal ) );
												}
											} }
										/>
									) ) }
								</div>
							</div>
						) }

						{ ( article.post_type || 'post' ) === 'post' && (
							<FormTokenField
								label={ __( 'Tags', 'ai-marketing-expert' ) }
								value={ article.tags || [] }
								suggestions={ ( taxonomies.tags || [] ).map( ( t ) => t.name ) }
								onChange={ ( tokens ) => setField( 'tags', tokens ) }
								placeholder={ __( 'Add tag...', 'ai-marketing-expert' ) }
							/>
						) }
					</Card>

					{ /* Image - tabbed interface */ }
						<Card title={ __( 'Featured Image', 'ai-marketing-expert' ) }>
							{ article.featured_image_url && (
								<div className="aime-featured-image-preview">
									<img src={ article.featured_image_url } alt={ article.title || 'Featured image' } />
									<Button
										variant="link"
										isDestructive
										className="aime-remove-image"
										onClick={ () => { setField( 'featured_image_url', '' ); setField( 'featured_image_id', 0 ); } }
									>
										{ __( 'Remove Image', 'ai-marketing-expert' ) }
									</Button>
								</div>
							) }
							<div className="aime-image-tabs">
								<div className="aime-image-tabs__nav">
									<button
										type="button"
										className={ `aime-image-tabs__tab${ imageTab === 'stock' ? ' is-active' : '' }` }
										onClick={ () => setImageTab( 'stock' ) }
									>
										<span className="aime-image-tabs__icon" aria-hidden="true">{ ICON_CAMERA }</span>
									{ __( 'Stock Photos', 'ai-marketing-expert' ) }
									</button>
									<button
										type="button"
										className={ `aime-image-tabs__tab${ imageTab === 'ai' ? ' is-active' : '' }` }
										onClick={ () => setImageTab( 'ai' ) }
									>
										<span className="aime-image-tabs__icon" aria-hidden="true">{ ICON_SPARKLE }</span>
										{ __( 'AI Generate', 'ai-marketing-expert' ) }
									</button>
									<button
										type="button"
										className={ `aime-image-tabs__tab${ imageTab === 'upload' ? ' is-active' : '' }` }
										onClick={ () => setImageTab( 'upload' ) }
									>
										<span className="aime-image-tabs__icon" aria-hidden="true">{ ICON_UPLOAD }</span>
									{ __( 'Upload', 'ai-marketing-expert' ) }
									</button>
								</div>
								<div className="aime-image-tabs__content">
									{ imageTab === 'stock' && (
										<div className="aime-image-tab-panel">
											{ stockReady === false ? (
												<>
													<p className="aime-image-tab-desc">
														{ __( 'Stock photo search needs a provider API key. Add one first — both Pexels and Pixabay are free and take about a minute to set up.', 'ai-marketing-expert' ) }
													</p>
													<Button
														variant="primary"
														onClick={ () => {
															window.location.href = `${ window.aimeData?.adminUrl || '/wp-admin/' }admin.php?page=ai-marketing-expert-settings&tab=stock_photos`;
														} }
													>
														{ __( 'Go to Settings → Stock Photos', 'ai-marketing-expert' ) }
													</Button>
												</>
											) : (
											<>
											<p className="aime-image-tab-desc">
												{ __( 'Search free stock photos and set one as the featured image. Photos are saved to your Media Library.', 'ai-marketing-expert' ) }
											</p>
											<div className="aime-stock-search">
												<TextControl
													value={ stockQuery }
													placeholder={ article.topic || article.title || __( 'e.g. laptop coffee desk', 'ai-marketing-expert' ) }
													onChange={ setStockQuery }
													onKeyDown={ ( e ) => { if ( e.key === 'Enter' ) { e.preventDefault(); handleStockSearch(); } } }
													__nextHasNoMarginBottom
												/>
												<Button variant="primary" isBusy={ stockSearching } disabled={ stockSearching } onClick={ () => handleStockSearch() }>
													{ stockSearching ? __( 'Searching...', 'ai-marketing-expert' ) : __( 'Search', 'ai-marketing-expert' ) }
												</Button>
											</div>
											{ stockError && <p className="aime-field-error aime-image-error">{ stockError }</p> }
											{ ! stockError && stockSearched && stockResults.length === 0 && ! stockSearching && (
												<p className="aime-field-hint">{ __( 'No photos found. Try a broader search term.', 'ai-marketing-expert' ) }</p>
											) }
											{ stockResults.length > 0 && (
												<div className="aime-stock-grid">
													{ stockResults.map( ( img ) => (
														<button
															key={ `${ img.provider }-${ img.id }` }
															type="button"
															className={ `aime-stock-grid__item${ stockImporting === String( img.id ) ? ' is-importing' : '' }` }
															disabled={ !! stockImporting }
															title={ img.alt || '' }
															onClick={ () => handleStockPick( img ) }
														>
															<img src={ img.thumb } alt={ img.alt || '' } loading="lazy" />
															{ stockImporting === String( img.id ) && <span className="aime-stock-grid__busy"><Spinner /></span> }
															{ img.photographer && <span className="aime-stock-grid__credit">{ img.photographer }</span> }
														</button>
													) ) }
												</div>
											) }
											</>
											) }
										</div>
									) }
									{ imageTab === 'ai' && (
										<div className="aime-image-tab-panel">
											<p className="aime-image-tab-desc">
												{ __( 'Generate a featured image from your article content using AI.', 'ai-marketing-expert' ) }
											</p>
											{ generatingImage ? (
											<div className="aime-image-generating">
												<LoadingBtn primary>{ imageProgress || __( 'Generating Image...', 'ai-marketing-expert' ) }</LoadingBtn>
												<p className="aime-image-progress-hint">{ __( 'Image generation may take 30-60 seconds depending on your AI model.', 'ai-marketing-expert' ) }</p>
											</div>
										) : (
											<>
											<Button
												variant="primary"
												disabled={ ! aiConfigured || ( ! article.title && ! article.content ) }
												title={ ! aiConfigured ? aiDisabledTitle : ( ! article.title && ! article.content ) ? __( 'Generate or write content first', 'ai-marketing-expert' ) : undefined }
												onClick={ async () => {
													setGeneratingImage( true );
													setImageError( '' );
													setImageProgress( __( 'Connecting to AI provider...', 'ai-marketing-expert' ) );
													const progressTimer1 = setTimeout( () => setImageProgress( __( 'Generating image, this may take a minute...', 'ai-marketing-expert' ) ), 5000 );
													const progressTimer2 = setTimeout( () => setImageProgress( __( 'Still working \u2014 AI is processing your image...', 'ai-marketing-expert' ) ), 20000 );
													const progressTimer3 = setTimeout( () => setImageProgress( __( 'Almost there \u2014 retrying if needed...', 'ai-marketing-expert' ) ), 45000 );
													slowWarning.start();
													try {
														const res = await post( '/content/generate/image', {
															title: article.title,
															content: article.content,
															article_id: id || 0,
														} );
														if ( res?.image_url ) {
															setField( 'featured_image_url', res.image_url );
															setField( 'featured_image_id', res.attachment_id || 0 );
															toast( __( 'Featured image generated!', 'ai-marketing-expert' ) );
														} else if ( res?.prompts ) {
															toast( __( 'Image prompt generated: ', 'ai-marketing-expert' ) + res.prompts[ 0 ] );
														}
													} catch ( e ) {
														const msg = e?.message || __( 'Image generation failed. Check your AI provider settings.', 'ai-marketing-expert' );
														setImageError( msg );
														toast( msg, 'error' );
													} finally {
														clearTimeout( progressTimer1 );
														clearTimeout( progressTimer2 );
														clearTimeout( progressTimer3 );
														slowWarning.stop();
														setImageProgress( '' );
														setGeneratingImage( false );
													}
												} }
											>
												{ __( 'Generate Image', 'ai-marketing-expert' ) }
											</Button>
											</>
										) }
											{ imageError && (
												<p className="aime-field-error aime-image-error">{ imageError }</p>
											) }
											{ ( ! article.title && ! article.content ) && (
												<p className="aime-field-hint">{ __( 'Write or generate article content first, then generate a featured image.', 'ai-marketing-expert' ) }</p>
											) }
										</div>
									) }
									{ imageTab === 'upload' && (
										<div className="aime-image-tab-panel">
											<p className="aime-image-tab-desc">
												{ __( 'Upload an image or pick one from your WordPress Media Library.', 'ai-marketing-expert' ) }
											</p>
											<Button
												variant="primary"
												onClick={ () => {
													const frame = wp.media( {
														title: __( 'Select Featured Image', 'ai-marketing-expert' ),
														library: { type: 'image' },
														multiple: false,
														button: { text: __( 'Use this image', 'ai-marketing-expert' ) },
													} );
													frame.on( 'select', () => {
														const attachment = frame.state().get( 'selection' ).first().toJSON();
														setField( 'featured_image_url', attachment.url );
														setField( 'featured_image_id', attachment.id || 0 );
													} );
													frame.open();
												} }
											>
												{ __( 'Open Media Library', 'ai-marketing-expert' ) }
											</Button>
										</div>
									) }
								</div>
							</div>
						</Card>

					{ id && ( versions.length > 0 || window.aimeSDK?.hasSlot?.( 'content.editor.humanize' ) ) && (
						<Card title={ __( 'Versions', 'ai-marketing-expert' ) }>
							{ versions.length === 0 ? (
								<p className="aime-empty-text">{ __( 'No saved versions yet.', 'ai-marketing-expert' ) }</p>
							) : (
								<div className="aime-version-list">
									{ versions.map( ( version ) => (
										<div className="aime-version-row" key={ version.id }>
											<div className="aime-version-meta">
												<span className="aime-version-label">{ version.label }</span>
												<span className="aime-version-time">{ version.created_at }</span>
											</div>
											<Button
												variant="secondary"
												isSmall
												onClick={ () => restoreVersion( version.id ) }
												className="aime-version-btn"
											>
												{ __( 'Restore', 'ai-marketing-expert' ) }
											</Button>
										</div>
									) ) }
								</div>
							) }
						</Card>
					) }
				</div>
			</div>
		</div>
	);
};

export default ArticleEditor;

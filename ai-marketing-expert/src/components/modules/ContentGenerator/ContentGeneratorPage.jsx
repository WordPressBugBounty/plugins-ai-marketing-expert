/**
 * Content Generator Page — main entry point with internal sidebar navigation.
 *
 * Returns { sidebar, content } to be rendered inside AppLayout.
 */

import { useState, useCallback } from '@wordpress/element';
import { __ } from '@wordpress/i18n';
import {
	postContent,
	page,
	chartBar,
	cog,
	edit,
	seen,
	starFilled,
	store,
} from '@wordpress/icons';
import AppLayout from '../../Layout/AppLayout';
import InternalSidebar from '../../Layout/InternalSidebar';
import Articles from './Articles';
import ArticleEditor from './ArticleEditor';
import ArticlePreview from './ArticlePreview';
import ContentAnalytics from './ContentAnalytics';
import ContentSettings from './ContentSettings';
import ExtensionSlot from '../../common/ExtensionSlot';
import ContentProPromo from './ContentProPromo';

const ContentGeneratorPage = () => {
	const parseHash = () => {
		const hash = window.location.hash.replace( '#', '' );
		if ( ! hash ) return { key: 'analytics', params: {} };
		const [ key, id ] = hash.split( '/' );
		return { key, params: id ? { id: parseInt( id ) || id } : {} };
	};

	const initial = parseHash();
	const [ view, setView ] = useState( initial.key );
	const [ viewParams, setViewParams ] = useState( initial.params );

	const navigate = useCallback( ( key, params = {} ) => {
		setView( key );
		setViewParams( params );
		window.location.hash = params.id ? `${ key }/${ params.id }` : key;
	}, [] );

	const sidebarItems = [
		{ key: 'analytics', label: __( 'Analytics', 'ai-marketing-expert' ), icon: chartBar },
		{ key: 'articles', label: __( 'Articles', 'ai-marketing-expert' ), icon: postContent },
		{ key: 'new-article', label: __( 'New Article', 'ai-marketing-expert' ), icon: edit },
		{ key: 'brand-voices', label: __( 'Brand Voices', 'ai-marketing-expert' ), icon: starFilled, proSlot: 'content.page.brand-voices' },
		{ key: 'bulk-queue', label: __( 'Bulk Queue', 'ai-marketing-expert' ), icon: postContent, proSlot: 'content.page.bulk-queue' },
		...( window.aimeData?.hasWooCommerce
			? [ { key: 'woo-writer', label: __( 'Woo Products', 'ai-marketing-expert' ), icon: store, proSlot: 'content.page.woo-writer' } ]
			: [] ),
		{ key: 'presets', label: __( 'Presets', 'ai-marketing-expert' ), icon: page, proSlot: 'content.page.presets' },
		{ key: 'settings', label: __( 'Settings', 'ai-marketing-expert' ), icon: cog },
	];

	const renderContent = () => {
		switch ( view ) {
			case 'analytics':
				return <ContentAnalytics onNavigate={ navigate } />;
			case 'articles':
				return <Articles onNavigate={ navigate } />;
			case 'new-article':
				return <ArticleEditor key="new" onBack={ () => navigate( 'articles' ) } onNavigate={ navigate } />;
			case 'brand-voices':
				return <ExtensionSlot name="content.page.brand-voices" fallback={ <ContentProPromo feature="brand-voices" /> } />;
			case 'edit-article':
				return <ArticleEditor key={ `edit-${ viewParams.id }` } id={ viewParams.id } onBack={ () => navigate( 'articles' ) } onNavigate={ navigate } />;
			case 'preview-article':
				return <ArticlePreview id={ viewParams.id } onBack={ () => navigate( 'articles' ) } onNavigate={ navigate } />;
			case 'bulk-queue':
				return <ExtensionSlot name="content.page.bulk-queue" onNavigate={ navigate } fallback={ <ContentProPromo feature="bulk-queue" /> } />;
			case 'woo-writer':
				return <ExtensionSlot name="content.page.woo-writer" fallback={ <ContentProPromo feature="woo-writer" /> } />;
			case 'presets':
				return <ExtensionSlot name="content.page.presets" fallback={ <ContentProPromo feature="presets" /> } />;
			case 'settings':
				return <ContentSettings initialTab={ viewParams.tab } />;
			default:
				return <ContentAnalytics onNavigate={ navigate } />;
		}
	};

	const sidebar = (
		<InternalSidebar
			items={ sidebarItems }
			activeKey={ view }
			onNavigate={ navigate }
		/>
	);

	return (
		<AppLayout module="content-generator" sidebar={ sidebar } subHeading={ __( 'Content Generator', 'ai-marketing-expert' ) }>
			{ renderContent() }
		</AppLayout>
	);
};

export default ContentGeneratorPage;

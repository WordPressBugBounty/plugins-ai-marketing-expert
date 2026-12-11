/**
 * AI Marketing Expert — Extension SDK (`window.aimeSDK`).
 *
 * Exposes shared UI components, hooks, API helpers, and page/slot registries so
 * separate add-on plugins (such as AI Marketing Expert Pro) can extend pages
 * and inject module views without duplicating core code.
 */

import AppLayout from './components/Layout/AppLayout';
import InternalSidebar from './components/Layout/InternalSidebar';
import Card from './components/common/Card';
import Loader from './components/common/Loader';
import ConfirmModal from './components/common/ConfirmModal';
import LoadingBtn from './components/common/LoadingBtn';
import Notice from './components/common/Notice';
import EmptyState from './components/common/EmptyState';
import ArcGauge from './components/common/ArcGauge';
import AiNotice, { isAiConfigured, aiDisabledTitle } from './components/common/AiNotice';
import { RankRow } from './components/common/RankBar';
import { SkeletonBlock } from './components/common/Skeleton';
import { toast } from './components/common/Toast';
import * as WpComponents from './components/common/WpComponents';
import * as SeoCharts from './components/modules/Seo/views/SeoCharts';
import { navigateToNewArticle } from './utils/seoContentBridge';
import useApi from './hooks/useApi';
import useSlowWarning from './hooks/useSlowWarning';
import useEmailUsage from './hooks/useEmailUsage';
import { apiGet, apiPost, apiPut, apiDelete } from './utils/api';
import { formatDateTime, formatDate, siteToday } from './utils/datetime';
import { SOCIAL_PLATFORMS, SOCIAL_POST_STATUS } from './utils/constants';
import { menuUrl } from './utils/menuUrl';
import { LANGUAGES, TONES, toneSelectOptions } from './utils/aiOptions';

const pages = {};
const slots = {};

const notifyUpdate = ( detail ) => {
	window.dispatchEvent( new CustomEvent( 'aime:extensions-updated', { detail } ) );
};

window.aimeSDK = {
	version: window.aimeData?.version || '1.0.0',
	components: {
		AppLayout,
		InternalSidebar,
		Card,
		Loader,
		ConfirmModal,
		LoadingBtn,
		Notice,
		EmptyState,
		ArcGauge,
		AiNotice,
		RankRow,
		SkeletonBlock,
		toast,
		WpComponents,
		SeoCharts,
	},
	hooks: {
		useApi,
		useSlowWarning,
		useEmailUsage,
	},
	utils: {
		apiGet,
		apiPost,
		apiPut,
		apiDelete,
		formatDateTime,
		formatDate,
		siteToday,
		SOCIAL_PLATFORMS,
		SOCIAL_POST_STATUS,
		menuUrl,
		navigateToNewArticle,
		isAiConfigured,
		aiDisabledTitle,
		LANGUAGES,
		TONES,
		EXTENDED_TONES: [],
		toneSelectOptions,
	},
	pages,
	slots,
	registerPage( slug, Component ) {
		if ( ! slug || ! Component ) return;
		pages[ slug ] = Component;
		notifyUpdate( { type: 'page', slug } );
	},
	getPage( slug ) {
		return pages[ slug ] || null;
	},
	registerSlot( name, Component ) {
		if ( ! name || ! Component ) return;
		slots[ name ] = Component;
		notifyUpdate( { type: 'slot', name } );
	},
	getSlot( name ) {
		return slots[ name ] || null;
	},
	hasSlot( name ) {
		return Boolean( slots[ name ] );
	},
};

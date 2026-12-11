/**
 * Bridge to the shared Free plugin SDK (`window.aimeSDK`).
 */

const getSDK = () => window.aimeSDK || {};
const getComponents = () => getSDK().components || {};
const getHooks = () => getSDK().hooks || {};
const getUtils = () => getSDK().utils || {};
const getWp = () => getComponents().WpComponents || {};

export const AppLayout = ( props ) => {
	const Comp = getComponents().AppLayout;
	return Comp ? <Comp { ...props } /> : props.children || null;
};
export const InternalSidebar = ( props ) => {
	const Comp = getComponents().InternalSidebar;
	return Comp ? <Comp { ...props } /> : null;
};
export const Card = ( props ) => {
	const Comp = getComponents().Card;
	return Comp ? <Comp { ...props } /> : <div>{ props.children }</div>;
};
export const Loader = ( props ) => {
	const Comp = getComponents().Loader;
	return Comp ? <Comp { ...props } /> : null;
};
export const ConfirmModal = ( props ) => {
	const Comp = getComponents().ConfirmModal;
	return Comp ? <Comp { ...props } /> : null;
};
export const LoadingBtn = ( props ) => {
	const Comp = getComponents().LoadingBtn;
	return Comp ? <Comp { ...props } /> : null;
};
export const Notice = ( props ) => {
	const Comp = getComponents().Notice;
	return Comp ? <Comp { ...props } /> : null;
};
export const EmptyState = ( props ) => {
	const Comp = getComponents().EmptyState;
	return Comp ? <Comp { ...props } /> : null;
};
export const ArcGauge = ( props ) => {
	const Comp = getComponents().ArcGauge;
	return Comp ? <Comp { ...props } /> : null;
};
export const AiNotice = ( props ) => {
	const Comp = getComponents().AiNotice;
	return Comp ? <Comp { ...props } /> : null;
};
export const RankRow = ( props ) => {
	const Comp = getComponents().RankRow;
	return Comp ? <Comp { ...props } /> : null;
};

export const toast = new Proxy(
	{},
	{
		get( _target, prop ) {
			const t = getComponents().toast;
			return t && typeof t[ prop ] === 'function' ? t[ prop ].bind( t ) : () => {};
		},
	}
);

const wpProxy = ( name ) => ( props ) => {
	const Comp = getWp()[ name ];
	return Comp ? <Comp { ...props } /> : null;
};

export const Button = wpProxy( 'Button' );
export const SelectControl = wpProxy( 'SelectControl' );
export const CheckboxControl = wpProxy( 'CheckboxControl' );
export const TextControl = wpProxy( 'TextControl' );
export const TextareaControl = wpProxy( 'TextareaControl' );
export const FormTokenField = wpProxy( 'FormTokenField' );
export const RangeControl = wpProxy( 'RangeControl' );
export const Modal = wpProxy( 'Modal' );
export const SearchControl = wpProxy( 'SearchControl' );
export const ToggleControl = wpProxy( 'ToggleControl' );
export const Spinner = wpProxy( 'Spinner' );
export const Icon = wpProxy( 'Icon' );

// Hooks
export const useApi = ( ...args ) => getHooks().useApi( ...args );
export const useSlowWarning = ( ...args ) => getHooks().useSlowWarning( ...args );
export const useEmailUsage = ( ...args ) => getHooks().useEmailUsage( ...args );

// Utils
export const apiGet = ( ...args ) => getUtils().apiGet( ...args );
export const apiPost = ( ...args ) => getUtils().apiPost( ...args );
export const apiPut = ( ...args ) => getUtils().apiPut( ...args );
export const apiDelete = ( ...args ) => getUtils().apiDelete( ...args );
export const formatDateTime = ( ...args ) => getUtils().formatDateTime( ...args );
export const formatDate = ( ...args ) => getUtils().formatDate( ...args );
export const menuUrl = ( ...args ) => getUtils().menuUrl( ...args );
export const isAiConfigured = ( ...args ) => ( getUtils().isAiConfigured ? getUtils().isAiConfigured( ...args ) : false );
export const aiDisabledTitle = ( ...args ) => ( getUtils().aiDisabledTitle ? getUtils().aiDisabledTitle( ...args ) : '' );
export const toneSelectOptions = ( ...args ) => getUtils().toneSelectOptions( ...args );
export const LANGUAGES = new Proxy( [], {
	get( _t, prop ) {
		const list = getUtils().LANGUAGES || [];
		const val = list[ prop ];
		return typeof val === 'function' ? val.bind( list ) : val;
	},
} );
export const EXTENDED_TONES = new Proxy( [], {
	get( _t, prop ) {
		const list = getUtils().EXTENDED_TONES || [];
		const val = list[ prop ];
		return typeof val === 'function' ? val.bind( list ) : val;
	},
} );

// SEO shared charts & bridge helpers
const getSeoCharts = () => getComponents().SeoCharts || {};
export const DonutChart = ( props ) => {
	const Comp = getSeoCharts().DonutChart;
	return Comp ? <Comp { ...props } /> : null;
};
export const HBarChart = ( props ) => {
	const Comp = getSeoCharts().HBarChart;
	return Comp ? <Comp { ...props } /> : null;
};
export const StackedBar = ( props ) => {
	const Comp = getSeoCharts().StackedBar;
	return Comp ? <Comp { ...props } /> : null;
};
export const SortArrow = ( props ) => {
	const Comp = getSeoCharts().SortArrow;
	return Comp ? <Comp { ...props } /> : null;
};
export const navigateToNewArticle = ( ...args ) =>
	getUtils().navigateToNewArticle ? getUtils().navigateToNewArticle( ...args ) : undefined;

export const SkeletonBlock = ( props ) => {
	const Comp = getComponents().SkeletonBlock;
	return Comp ? <Comp { ...props } /> : null;
};

export const siteToday = ( ...args ) => ( getUtils().siteToday ? getUtils().siteToday( ...args ) : '' );
export const SOCIAL_PLATFORMS = new Proxy( {}, {
	get( _t, prop ) { return ( getUtils().SOCIAL_PLATFORMS || {} )[ prop ]; },
	ownKeys() { return Reflect.ownKeys( getUtils().SOCIAL_PLATFORMS || {} ); },
	getOwnPropertyDescriptor( _t, prop ) {
		const obj = getUtils().SOCIAL_PLATFORMS || {};
		return prop in obj ? { enumerable: true, configurable: true, value: obj[ prop ] } : undefined;
	},
} );
export const SOCIAL_POST_STATUS = new Proxy( {}, {
	get( _t, prop ) { return ( getUtils().SOCIAL_POST_STATUS || {} )[ prop ]; },
	ownKeys() { return Reflect.ownKeys( getUtils().SOCIAL_POST_STATUS || {} ); },
	getOwnPropertyDescriptor( _t, prop ) {
		const obj = getUtils().SOCIAL_POST_STATUS || {};
		return prop in obj ? { enumerable: true, configurable: true, value: obj[ prop ] } : undefined;
	},
} );

/**
 * Google A2UI Declarative Surface Renderer for WooCommerce Shopping Agent.
 *
 * Maps declarative A2UI v0.8 JSON blueprints (`components` + `dataModel`)
 * into native, interactive WooCommerce shopping components inside the chat widget.
 */

import { useState } from '@wordpress/element';
import { __ } from '@wordpress/i18n';

const ProductCardItem = ( { product, enableBuyNow, cartUrl } ) => {
	const [ adding, setAdding ] = useState( false );
	const [ added, setAdded ] = useState( false );

	const handleAddToCart = async () => {
		if ( ! product.is_simple ) {
			window.open( product.url, '_blank', 'noopener,noreferrer' );
			return;
		}
		setAdding( true );
		try {
			await fetch( product.add_to_cart_url, { credentials: 'same-origin' } );
			setAdded( true );
		} catch ( e ) {
			window.location.href = product.add_to_cart_url;
		}
		setAdding( false );
	};

	return (
		<div className="aime-a2ui-card">
			{ product.image && (
				<img src={ product.image } alt={ product.title } className="aime-a2ui-card-img" loading="lazy" />
			) }
			<div className="aime-a2ui-card-body">
				<a href={ product.url } target="_blank" rel="noopener noreferrer" className="aime-a2ui-card-title">
					{ product.title }
				</a>
				{ product.price_html && <div className="aime-a2ui-card-price">{ product.price_html }</div> }
				<span className={ `aime-a2ui-badge${ product.in_stock ? '' : ' aime-a2ui-badge--out' }` }>
					{ product.in_stock ? __( 'In Stock', 'ai-marketing-expert' ) : __( 'Out of Stock', 'ai-marketing-expert' ) }
				</span>
				<div className="aime-a2ui-actions">
					{ added ? (
						<a href={ cartUrl || '/cart/' } className="aime-a2ui-btn">
							{ __( 'Added ✓ View Cart', 'ai-marketing-expert' ) }
						</a>
					) : (
						<button type="button" className="aime-a2ui-btn" onClick={ handleAddToCart } disabled={ adding || ! product.in_stock }>
							{ adding
								? __( 'Adding...', 'ai-marketing-expert' )
								: product.is_simple
									? __( 'Add to Cart', 'ai-marketing-expert' )
									: __( 'Select Options', 'ai-marketing-expert' ) }
						</button>
					) }
					{ enableBuyNow && product.buy_now_url && (
						<a href={ product.buy_now_url } className="aime-a2ui-btn aime-a2ui-btn--secondary">
							{ __( 'Buy Now', 'ai-marketing-expert' ) }
						</a>
					) }
				</div>
			</div>
		</div>
	);
};

const OrderLookupWidget = ( { props = {} } ) => {
	const [ orderId, setOrderId ] = useState( '' );
	const [ email, setEmail ] = useState( '' );
	const [ loading, setLoading ] = useState( false );
	const [ error, setError ] = useState( '' );
	const [ statusSurface, setStatusSurface ] = useState( null );

	const handleSubmit = async ( e ) => {
		e.preventDefault();
		setLoading( true );
		setError( '' );
		try {
			const apiBase = ( window.aimeChatbot?.apiUrl || '/wp-json/aime/v1' ).replace( /\/$/, '' );
			const res = await fetch( `${ apiBase }/chatbot/public/a2ui-action`, {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify( {
					action: props.actionName || 'lookup_order',
					payload: { order_id: orderId, email },
				} ),
			} );
			const data = await res.json();
			if ( ! res.ok || ! data?.success ) {
				setError( data?.message || __( 'Order not found.', 'ai-marketing-expert' ) );
			} else {
				setStatusSurface( data.surface );
			}
		} catch ( err ) {
			setError( __( 'Could not check order status right now.', 'ai-marketing-expert' ) );
		}
		setLoading( false );
	};

	if ( statusSurface ) {
		return <A2uiSurfaceRenderer action={ statusSurface } />;
	}

	return (
		<form className="aime-a2ui-order-box" onSubmit={ handleSubmit }>
			<h4>{ props.title || __( 'Track Your Order', 'ai-marketing-expert' ) }</h4>
			<input
				type="text"
				className="aime-a2ui-input"
				placeholder={ __( 'Order Number (e.g. 1042)', 'ai-marketing-expert' ) }
				value={ orderId }
				onChange={ ( e ) => setOrderId( e.target.value ) }
				required
			/>
			<input
				type="email"
				className="aime-a2ui-input"
				placeholder={ __( 'Billing Email Address', 'ai-marketing-expert' ) }
				value={ email }
				onChange={ ( e ) => setEmail( e.target.value ) }
				required
			/>
			{ error && <div className="aime-a2ui-error">{ error }</div> }
			<button type="submit" className="aime-a2ui-btn" disabled={ loading }>
				{ loading ? __( 'Checking...', 'ai-marketing-expert' ) : ( props.submitText || __( 'Check Order Status', 'ai-marketing-expert' ) ) }
			</button>
		</form>
	);
};

const OrderStatusWidget = ( { data = {} } ) => (
	<div className="aime-a2ui-order-box">
		<h4>{ __( 'Order', 'ai-marketing-expert' ) } #{ data.order_number }</h4>
		<div>
			<span className="aime-a2ui-badge">{ data.status }</span>
			{ data.date && <span style={ { marginLeft: 8, fontSize: 11.5, color: '#64748b' } }>{ data.date }</span> }
		</div>
		{ Array.isArray( data.items ) && data.items.length > 0 && (
			<ul style={ { margin: '4px 0', paddingLeft: 16, fontSize: 12, color: '#334155' } }>
				{ data.items.map( ( it, i ) => (
					<li key={ i }>{ it.name } × { it.qty }</li>
				) ) }
			</ul>
		) }
		<div style={ { fontSize: 12.5, fontWeight: 700, color: '#0f172a' } }>
			{ __( 'Total:', 'ai-marketing-expert' ) } { data.total }
		</div>
		{ data.view_url && (
			<a href={ data.view_url } target="_blank" rel="noopener noreferrer" className="aime-a2ui-btn aime-a2ui-btn--secondary">
				{ __( 'View Full Order', 'ai-marketing-expert' ) }
			</a>
		) }
	</div>
);

const A2uiSurfaceRenderer = ( { action } ) => {
	const rootComp = Array.isArray( action?.components ) ? action.components[ 0 ] : null;
	const dataModel = action?.dataModel || {};

	if ( ! rootComp ) return null;

	return (
		<div className="aime-a2ui-surface" data-a2ui-protocol={ action.protocol || 'a2ui/v0.8' }>
			{ rootComp.type === 'ProductCarousel' && Array.isArray( dataModel.products ) && (
				<div className="aime-a2ui-carousel">
					{ dataModel.products.map( ( p ) => (
						<ProductCardItem
							key={ p.product_id }
							product={ p }
							enableBuyNow={ !! rootComp.props?.enableBuyNow }
							cartUrl={ rootComp.props?.cartUrl }
						/>
					) ) }
				</div>
			) }
			{ rootComp.type === 'OrderLookupForm' && <OrderLookupWidget props={ rootComp.props } /> }
			{ rootComp.type === 'OrderStatusCard' && <OrderStatusWidget data={ dataModel } /> }
		</div>
	);
};

export default A2uiSurfaceRenderer;

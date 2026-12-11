<?php
/**
 * Google A2UI Declarative Surface Builder for WooCommerce Shopping Agent (Pro).
 *
 * Emits declarative A2UI JSON surfaces (`type: 'a2ui_surface'`, `protocol: 'a2ui/v0.8'`)
 * that the Pro widget renderer draws using native, brand-styled React components:
 * - ProductCarousel / ProductCard (with 1-click AJAX Add-to-Cart & Direct Checkout)
 * - OrderLookupForm (visitor enters Order # + Billing Email -> typed userAction)
 * - OrderStatusCard (live WooCommerce order status, items & total)
 *
 * @package WPSpace\AiMarketingExpert\Modules\Chatbot\Services
 */

namespace WPSpace\AiMarketingExpert\Modules\Chatbot\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class A2uiWooService {

	/**
	 * Filter `aime_chatbot_response_actions`: convert WooCommerce product actions
	 * and order-tracking intents into declarative Google A2UI surfaces.
	 */
	public static function build_a2ui_actions( array $actions, $bot, string $visitor_message, string $ai_content, bool $enable_buy_now ): array {
		if ( ! class_exists( 'WooCommerce' ) ) {
			return $actions;
		}

		$a2ui_actions   = array();
		$product_cards  = array();
		$other_actions  = array();

		foreach ( $actions as $act ) {
			if ( is_array( $act ) && ( $act['type'] ?? '' ) === 'product' && ! empty( $act['product_id'] ) ) {
				$enriched = self::enrich_product( (int) $act['product_id'], $act, $enable_buy_now );
				if ( $enriched ) {
					$product_cards[] = $enriched;
				}
			} else {
				$other_actions[] = $act;
			}
		}

		// If product recommendations were parsed, wrap them in a declarative A2UI ProductCarousel surface.
		if ( ! empty( $product_cards ) ) {
			$a2ui_actions[] = array(
				'type'      => 'a2ui_surface',
				'protocol'  => 'a2ui/v0.8',
				'catalog'   => 'woocommerce-shopping-v1',
				'surfaceId' => 'woo-products-' . wp_generate_password( 6, false ),
				'components' => array(
					array(
						'id'    => 'root',
						'type'  => 'ProductCarousel',
						'props' => array(
							'title'         => __( 'Recommended Products', 'ai-marketing-expert' ),
							'enableBuyNow'  => $enable_buy_now,
							'checkoutUrl'   => function_exists( 'wc_get_checkout_url' ) ? wc_get_checkout_url() : home_url( '/checkout/' ),
							'cartUrl'       => function_exists( 'wc_get_cart_url' ) ? wc_get_cart_url() : home_url( '/cart/' ),
						),
					),
				),
				'dataModel' => array(
					'products' => $product_cards,
				),
			);
		}

		// Detect order tracking intent in visitor message -> emit interactive A2UI OrderLookupForm surface.
		if ( preg_match( '/\b(track|order status|my order|where is my order|shipment|delivery status)\b|অর্ডার/iu', $visitor_message ) ) {
			$a2ui_actions[] = array(
				'type'      => 'a2ui_surface',
				'protocol'  => 'a2ui/v0.8',
				'catalog'   => 'woocommerce-shopping-v1',
				'surfaceId' => 'woo-order-lookup-' . wp_generate_password( 6, false ),
				'components' => array(
					array(
						'id'    => 'root',
						'type'  => 'OrderLookupForm',
						'props' => array(
							'title'      => __( 'Track Your Order', 'ai-marketing-expert' ),
							'submitText' => __( 'Check Order Status', 'ai-marketing-expert' ),
							'actionName' => 'lookup_order',
						),
					),
				),
				'dataModel' => array(),
			);
		}

		return array_merge( $other_actions, $a2ui_actions );
	}

	/**
	 * Enrich a WooCommerce product with live price, stock, thumbnail, and 1-click cart URLs.
	 */
	private static function enrich_product( int $product_id, array $fallback, bool $enable_buy_now ): ?array {
		$product = function_exists( 'wc_get_product' ) ? wc_get_product( $product_id ) : null;
		if ( ! $product ) {
			return array(
				'product_id'     => $product_id,
				'title'          => (string) ( $fallback['title'] ?? '' ),
				'price_html'     => (string) ( $fallback['price'] ?? '' ),
				'image'          => (string) ( $fallback['image'] ?? '' ),
				'url'            => (string) ( $fallback['url'] ?? '' ),
				'in_stock'       => true,
				'is_simple'      => true,
				'add_to_cart_url' => add_query_arg( 'add-to-cart', $product_id, home_url( '/' ) ),
				'buy_now_url'    => $enable_buy_now ? add_query_arg( 'add-to-cart', $product_id, function_exists( 'wc_get_checkout_url' ) ? wc_get_checkout_url() : home_url( '/checkout/' ) ) : '',
			);
		}

		$img_id  = $product->get_image_id();
		$img_url = $img_id ? wp_get_attachment_image_url( $img_id, 'woocommerce_thumbnail' ) : ( $fallback['image'] ?? '' );
		$is_simple = $product->is_type( 'simple' ) && $product->is_purchasable() && $product->is_in_stock();
		$checkout  = function_exists( 'wc_get_checkout_url' ) ? wc_get_checkout_url() : home_url( '/checkout/' );

		return array(
			'product_id'      => $product->get_id(),
			'title'           => $product->get_name(),
			'price_html'      => wp_strip_all_tags( $product->get_price_html() ),
			'on_sale'         => $product->is_on_sale(),
			'in_stock'        => $product->is_in_stock(),
			'is_simple'       => $is_simple,
			'rating'          => (float) $product->get_average_rating(),
			'image'           => (string) $img_url,
			'url'             => get_permalink( $product->get_id() ),
			'add_to_cart_url' => $is_simple ? add_query_arg( 'add-to-cart', $product->get_id(), home_url( '/' ) ) : get_permalink( $product->get_id() ),
			'buy_now_url'     => ( $enable_buy_now && $is_simple ) ? add_query_arg( 'add-to-cart', $product->get_id(), $checkout ) : '',
		);
	}

	/**
	 * Handle typed Google A2UI `userAction` events from the public chat widget.
	 */
	public static function handle_user_action( \WP_REST_Request $request ): \WP_REST_Response {
		$action  = sanitize_key( (string) $request->get_param( 'action' ) );
		$payload = (array) $request->get_param( 'payload' );

		if ( 'lookup_order' === $action ) {
			return self::handle_order_lookup( $payload );
		}

		return new \WP_REST_Response( array(
			'success' => false,
			'message' => __( 'Unsupported A2UI action.', 'ai-marketing-expert' ),
		), 400 );
	}

	/**
	 * Verify Order # + Billing Email and return a live A2UI OrderStatusCard surface.
	 */
	private static function handle_order_lookup( array $payload ): \WP_REST_Response {
		if ( ! function_exists( 'wc_get_order' ) ) {
			return new \WP_REST_Response( array( 'success' => false, 'message' => __( 'WooCommerce is not active.', 'ai-marketing-expert' ) ), 400 );
		}

		$order_id = absint( preg_replace( '/[^0-9]/', '', (string) ( $payload['order_id'] ?? '' ) ) );
		$email    = sanitize_email( (string) ( $payload['email'] ?? '' ) );

		if ( ! $order_id || ! is_email( $email ) ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Please enter a valid Order Number and Billing Email.', 'ai-marketing-expert' ),
			), 400 );
		}

		$order = wc_get_order( $order_id );
		if ( ! $order || strtolower( trim( (string) $order->get_billing_email() ) ) !== strtolower( $email ) ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'We could not find an order matching that number and email.', 'ai-marketing-expert' ),
			), 404 );
		}

		$items = array();
		foreach ( $order->get_items() as $item ) {
			$items[] = array(
				'name' => $item->get_name(),
				'qty'  => (int) $item->get_quantity(),
			);
		}

		return new \WP_REST_Response( array(
			'success' => true,
			'surface' => array(
				'type'      => 'a2ui_surface',
				'protocol'  => 'a2ui/v0.8',
				'catalog'   => 'woocommerce-shopping-v1',
				'surfaceId' => 'woo-order-status-' . $order->get_id(),
				'components' => array(
					array(
						'id'   => 'root',
						'type' => 'OrderStatusCard',
					),
				),
				'dataModel' => array(
					'order_number' => $order->get_order_number(),
					'status'       => wc_get_order_status_name( $order->get_status() ),
					'status_slug'  => $order->get_status(),
					'total'        => wp_strip_all_tags( $order->get_formatted_order_total() ),
					'date'         => $order->get_date_created() ? $order->get_date_created()->date_i18n( get_option( 'date_format' ) ) : '',
					'items'        => $items,
					'view_url'     => $order->get_view_order_url(),
				),
			),
		) );
	}
}

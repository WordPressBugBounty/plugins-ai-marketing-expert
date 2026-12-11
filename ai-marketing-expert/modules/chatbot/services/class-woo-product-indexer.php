<?php
/**
 * WooCommerce Product Catalog Indexer (Pro).
 *
 * @package WPSpace\AiMarketingExpert\Modules\Chatbot\Services
 */

// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

namespace WPSpace\AiMarketingExpert\Modules\Chatbot\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class WooProductIndexer {

	public static function index_products( int $bot_id ): array {
		global $wpdb;

		if ( ! class_exists( 'WooCommerce' ) ) {
			return array( 'indexed' => 0, 'errors' => array( __( 'WooCommerce is not active.', 'ai-marketing-expert' ) ) );
		}

		$table = $wpdb->prefix . 'aime_chatbot_knowledge';
		$products = get_posts( array(
			'post_type'      => 'product',
			'post_status'    => 'publish',
			'posts_per_page' => 200,
		) );

		$indexed = 0;
		$now     = current_time( 'mysql', true );

		foreach ( $products as $post ) {
			$wc_product = function_exists( 'wc_get_product' ) ? wc_get_product( $post->ID ) : null;
			if ( ! $wc_product ) {
				continue;
			}

			$parts   = array();
			$parts[] = 'Product: ' . $wc_product->get_name();
			$parts[] = 'Product ID: ' . $wc_product->get_id();
			$parts[] = 'Price: ' . wp_strip_all_tags( $wc_product->get_price_html() );
			$parts[] = 'Stock: ' . ( $wc_product->is_in_stock() ? 'In Stock' : 'Out of Stock' );
			$parts[] = 'URL: ' . get_permalink( $post->ID );
			if ( $wc_product->get_sku() ) {
				$parts[] = 'SKU: ' . $wc_product->get_sku();
			}
			$short = wp_strip_all_tags( $wc_product->get_short_description() );
			if ( $short ) {
				$parts[] = 'Summary: ' . $short;
			}
			$desc = wp_strip_all_tags( $wc_product->get_description() );
			if ( $desc ) {
				$parts[] = 'Details: ' . mb_substr( $desc, 0, 1200 );
			}

			$content = implode( "\n", $parts );
			$meta    = wp_json_encode( array(
				'title'      => $wc_product->get_name(),
				'url'        => get_permalink( $post->ID ),
				'price'      => $wc_product->get_price(),
				'sku'        => $wc_product->get_sku(),
				'in_stock'   => $wc_product->is_in_stock(),
				'product_id' => $wc_product->get_id(),
			) );

			$existing_id = $wpdb->get_var( $wpdb->prepare(
				"SELECT id FROM %i WHERE bot_id = %d AND type = 'woo_product' AND source_id = %d LIMIT 1",
				$table, $bot_id, $post->ID
			) );

			if ( $existing_id ) {
				$wpdb->update(
					$table,
					array( 'title' => $wc_product->get_name(), 'content' => $content, 'metadata' => $meta, 'status' => 'indexed', 'updated_at' => $now ),
					array( 'id' => (int) $existing_id )
				);
			} else {
				$wpdb->insert(
					$table,
					array(
						'bot_id'     => $bot_id,
						'type'       => 'woo_product',
						'source_id'  => $post->ID,
						'title'      => $wc_product->get_name(),
						'content'    => $content,
						'metadata'   => $meta,
						'status'     => 'indexed',
						'created_at' => $now,
						'updated_at' => $now,
					)
				);
			}
			$indexed++;
		}

		return array( 'indexed' => $indexed, 'errors' => array() );
	}
}

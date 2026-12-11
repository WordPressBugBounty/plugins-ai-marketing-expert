<?php
/**
 * AI Chatbot Pro Extension Bootstrap (Google A2UI WooCommerce Shopping Agent + Takeover & Export).
 *
 * @package WPSpace\AiMarketingExpert\Modules\Chatbot
 */

namespace WPSpace\AiMarketingExpert\Modules\Chatbot;

use WPSpace\AiMarketingExpert\Modules\Chatbot\Controllers\ConversationController;
use WPSpace\AiMarketingExpert\Modules\Chatbot\Services\A2uiWooService;
use WPSpace\AiMarketingExpert\Modules\Chatbot\Services\WooProductIndexer;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class ChatbotPro {

	public static function init(): void {
		add_action( 'aime_chatbot_register_routes', array( __CLASS__, 'register_routes' ), 10, 2 );
		add_filter( 'aime_chatbot_index_knowledge_type', array( __CLASS__, 'index_woo_products' ), 10, 4 );
		add_filter( 'aime_chatbot_response_actions', array( A2uiWooService::class, 'build_a2ui_actions' ), 10, 5 );
		add_action( 'aime_chatbot_enqueue_widget_assets', array( __CLASS__, 'enqueue_a2ui_widget_assets' ) );
		add_filter( 'aime_chatbot_sanitize_theme_config', array( __CLASS__, 'sanitize_proactive_nudge' ) );
		add_filter( 'aime_chatbot_widget_config', array( __CLASS__, 'inject_proactive_nudge_config' ), 10, 3 );
	}

	public static function register_routes( string $ns, $base_controller ): void {
		$perm = array( $base_controller, 'admin_permission' );
		$c    = new ConversationController();

		register_rest_route( $ns, '/chatbot/conversations/(?P<id>\d+)/takeover', array(
			'methods'             => 'POST',
			'callback'            => array( $c, 'takeover' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/chatbot/conversations/export', array(
			'methods'             => 'POST',
			'callback'            => array( $c, 'export' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/chatbot/conversations/(?P<id>\d+)/export', array(
			'methods'             => 'GET',
			'callback'            => array( $c, 'export_single' ),
			'permission_callback' => $perm,
		) );

		// Public Google A2UI typed userAction endpoint (e.g. Order Status Lookup).
		register_rest_route( $ns, '/chatbot/public/a2ui-action', array(
			'methods'             => 'POST',
			'callback'            => array( A2uiWooService::class, 'handle_user_action' ),
			'permission_callback' => array( $base_controller, 'public_permission' ),
		) );
	}

	public static function index_woo_products( $result, int $bot_id, string $type, $indexer ) {
		if ( 'woo_product' !== $type ) {
			return $result;
		}
		return WooProductIndexer::index_products( $bot_id );
	}

	public static function enqueue_a2ui_widget_assets(): void {
		$script = AIMARKETING_EXPERTPROPRO_DIR . 'build/pro-chatbot-a2ui.js';
		if ( ! file_exists( $script ) ) {
			return;
		}
		$asset_file = AIMARKETING_EXPERTPROPRO_DIR . 'build/pro-chatbot-a2ui.asset.php';
		$asset      = file_exists( $asset_file ) ? include $asset_file : array( 'dependencies' => array(), 'version' => AIMARKETING_EXPERTPROPRO_VERSION );
		$version    = $asset['version'] ?? AIMARKETING_EXPERTPROPRO_VERSION;
		$deps       = array_unique( array_merge( $asset['dependencies'] ?? array(), array( 'aime-chatbot-widget' ) ) );

		wp_enqueue_script(
			'aime-pro-chatbot-a2ui',
			AIMARKETING_EXPERTPROPRO_URL . 'build/pro-chatbot-a2ui.js',
			$deps,
			$version,
			true
		);

		if ( file_exists( AIMARKETING_EXPERTPROPRO_DIR . 'build/pro-chatbot-a2ui.css' ) ) {
			wp_enqueue_style(
				'aime-pro-chatbot-a2ui',
				AIMARKETING_EXPERTPROPRO_URL . 'build/pro-chatbot-a2ui.css',
				array( 'aime-chatbot-widget' ),
				$version
			);
		}
	}

	public static function sanitize_proactive_nudge( array $theme_config ): array {
		if ( isset( $theme_config['proactive_nudge'] ) && is_array( $theme_config['proactive_nudge'] ) ) {
			$raw = $theme_config['proactive_nudge'];
			$theme_config['proactive_nudge'] = array(
				'enabled'       => ! empty( $raw['enabled'] ),
				'delay_seconds' => max( 1, min( 120, absint( $raw['delay_seconds'] ?? 10 ) ) ),
				'message'       => sanitize_text_field( (string) ( $raw['message'] ?? '' ) ),
			);
		}
		return $theme_config;
	}

	public static function inject_proactive_nudge_config( array $widget_config, $bot, array $theme_config ): array {
		$nudge = $theme_config['proactive_nudge'] ?? array();
		if ( ! empty( $nudge['enabled'] ) && ! empty( $nudge['message'] ) ) {
			$widget_config['proactiveNudge'] = array(
				'enabled'       => true,
				'delay_seconds' => max( 1, min( 120, absint( $nudge['delay_seconds'] ?? 10 ) ) ),
				'message'       => sanitize_text_field( (string) $nudge['message'] ),
			);
		}
		return $widget_config;
	}
}

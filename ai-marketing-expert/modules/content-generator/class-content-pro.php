<?php
/**
 * AI Content Generator Pro Extension Bootstrap.
 *
 * Provides:
 * - Brand Voices & Article Version History / Restore
 * - Custom Generation Presets
 * - Contextual Auto Internal Linking on Publish
 * - SEO Multi-Plugin Auto-Sync (Yoast, Rank Math, AIOSEO, SEOPress, Slim SEO, TSF)
 *
 * @package WPSpace\AiMarketingExpert\Modules\ContentGenerator
 */

namespace WPSpace\AiMarketingExpert\Modules\ContentGenerator;

use WPSpace\AiMarketingExpert\Modules\ContentGenerator\Controllers\PresetController;
use WPSpace\AiMarketingExpert\Modules\ContentGenerator\Controllers\WorkflowController;
use WPSpace\AiMarketingExpert\Modules\ContentGenerator\Controllers\BulkController;
use WPSpace\AiMarketingExpert\Modules\ContentGenerator\Services\InternalLinkService;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class ContentGeneratorPro {

	public static function init(): void {
		add_action( 'aime_content_register_routes', array( __CLASS__, 'register_routes' ), 10, 2 );
		add_action( 'aime_content_save_article_version', array( __CLASS__, 'save_article_version' ), 10, 2 );
		add_filter( 'aime_content_brand_voice_prompt', array( __CLASS__, 'filter_brand_voice_prompt' ), 10, 2 );
		add_filter( 'aime_content_pre_publish_html', array( __CLASS__, 'filter_pre_publish_html' ), 10, 2 );
		add_action( 'aime_content_sync_seo_plugins', array( __CLASS__, 'sync_seo_plugins' ), 10, 5 );
		require_once __DIR__ . '/controllers/class-bulk-controller.php';
		add_action( BulkController::CRON_HOOK, array( BulkController::class, 'cron_process' ) );
	}

	public static function register_routes( string $ns, $base_controller ): void {
		$perm = array( $base_controller, 'admin_permission' );
		$c = new PresetController();

		// GET /content/presets
		register_rest_route( $ns, '/content/presets', array(
			'methods'             => 'GET',
			'callback'            => array( $c, 'index' ),
			'permission_callback' => $perm,
		) );

		// POST /content/presets
		register_rest_route( $ns, '/content/presets', array(
			'methods'             => 'POST',
			'callback'            => array( $c, 'store' ),
			'permission_callback' => $perm,
			'args'                => array(
				'name'       => array( 'type' => 'string', 'required' => true, 'sanitize_callback' => 'sanitize_text_field' ),
				'tone'       => array( 'type' => 'string', 'default' => 'professional', 'sanitize_callback' => 'sanitize_text_field' ),
				'style'      => array( 'type' => 'string', 'default' => 'blog_post', 'sanitize_callback' => 'sanitize_text_field' ),
				'word_count' => array( 'type' => 'integer', 'default' => 1000, 'sanitize_callback' => 'absint' ),
			),
		) );

		// PUT /content/presets/{id}
		register_rest_route( $ns, '/content/presets/(?P<id>\d+)', array(
			'methods'             => 'PUT',
			'callback'            => array( $c, 'update' ),
			'permission_callback' => $perm,
		) );

		// DELETE /content/presets/{id}
		register_rest_route( $ns, '/content/presets/(?P<id>\d+)', array(
			'methods'             => 'DELETE',
			'callback'            => array( $c, 'destroy' ),
			'permission_callback' => $perm,
		) );

		$c = new WorkflowController();

		register_rest_route( $ns, '/content/articles/(?P<id>\d+)/versions', array(
			'methods'             => 'GET',
			'callback'            => array( $c, 'get_versions' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/content/articles/(?P<id>\d+)/versions/(?P<version_id>\d+)/restore', array(
			'methods'             => 'POST',
			'callback'            => array( $c, 'restore_version' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/content/brand-voices', array(
			array(
				'methods'             => 'GET',
				'callback'            => array( $c, 'get_brand_voices' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => 'POST',
				'callback'            => array( $c, 'save_brand_voice' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/content/brand-voices/generate', array(
			'methods'             => 'POST',
			'callback'            => array( $c, 'generate_brand_voice' ),
			'permission_callback' => $perm,
			'args'                => array(
				'business_name' => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_text_field' ),
				'industry'      => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_text_field' ),
				'audience'      => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_textarea_field' ),
				'personality'   => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_textarea_field' ),
				'goals'         => array( 'type' => 'string', 'default' => '', 'sanitize_callback' => 'sanitize_textarea_field' ),
			),
		) );

		register_rest_route( $ns, '/content/brand-voices/(?P<id>\d+)', array(
			array(
				'methods'             => 'PUT',
				'callback'            => array( $c, 'save_brand_voice' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => 'DELETE',
				'callback'            => array( $c, 'delete_brand_voice' ),
				'permission_callback' => $perm,
			),
		) );

		// Pro Bulk Article Generator Queue routes.
		$bulk = new BulkController();
		register_rest_route( $ns, '/content/bulk-queue', array(
			array(
				'methods'             => 'GET',
				'callback'            => array( $bulk, 'index' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => 'POST',
				'callback'            => array( $bulk, 'enqueue' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/content/bulk-queue/process-next', array(
			'methods'             => 'POST',
			'callback'            => array( $bulk, 'process_next' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/content/bulk-queue/(?P<id>[a-zA-Z0-9_-]+)', array(
			'methods'             => 'DELETE',
			'callback'            => array( $bulk, 'destroy' ),
			'permission_callback' => $perm,
		) );


	}

	public static function save_article_version( int $article_id, string $label = '' ): void {
		WorkflowController::save_article_version( $article_id, $label );
	}

	public static function filter_brand_voice_prompt( string $prompt, int $brand_voice_id ): string {
		$resolved = WorkflowController::get_brand_voice_prompt( $brand_voice_id );
		return '' !== $resolved ? $resolved : $prompt;
	}

	public static function filter_pre_publish_html( string $html, $article ): string {
		$cg_settings         = get_option( 'aime_content-generator_settings', array() );
		$auto_internal_links = isset( $cg_settings['auto_internal_links'] ) ? (bool) $cg_settings['auto_internal_links'] : true;
		if ( ! $auto_internal_links ) {
			return $html;
		}
		$linker = new InternalLinkService();
		return $linker->inject_internal_links( $html, (int) ( $article->wp_post_id ?? 0 ), 3 );
	}

	public static function sync_seo_plugins( int $wp_post_id, string $focus, string $meta_title, string $meta_desc, int $initial_score ): void {
		if ( '' !== $meta_title ) {
			update_post_meta( $wp_post_id, '_yoast_wpseo_title', $meta_title );
			update_post_meta( $wp_post_id, 'rank_math_title', $meta_title );
			update_post_meta( $wp_post_id, '_aioseo_title', $meta_title );
		}
		if ( '' !== $meta_desc ) {
			update_post_meta( $wp_post_id, '_yoast_wpseo_metadesc', $meta_desc );
			update_post_meta( $wp_post_id, 'rank_math_description', $meta_desc );
			update_post_meta( $wp_post_id, '_aioseo_description', $meta_desc );
		}
		if ( '' !== $focus ) {
			update_post_meta( $wp_post_id, '_yoast_wpseo_focuskw', $focus );
			update_post_meta( $wp_post_id, 'rank_math_focus_keyword', $focus );
			update_post_meta( $wp_post_id, '_aioseo_keywords', $focus );
		}
		if ( $initial_score > 0 ) {
			update_post_meta( $wp_post_id, 'rank_math_seo_score', $initial_score );
		}
		if ( class_exists( '\WPSpace\AiMarketingExpert\Modules\Seo\Services\SeoAdapterService' ) ) {
			\WPSpace\AiMarketingExpert\Modules\Seo\Services\SeoAdapterService::sync( $wp_post_id, $focus, $meta_title, $meta_desc, $initial_score );
		}
	}
}

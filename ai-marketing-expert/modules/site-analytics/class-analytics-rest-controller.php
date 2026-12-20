<?php
/**
 * Site Analytics REST Controller (Free Core).
 *
 * @package WPSpace\AiMarketingExpert\Modules\SiteAnalytics
 */

namespace WPSpace\AiMarketingExpert\Modules\SiteAnalytics;

use WP_REST_Request;
use WP_REST_Response;
use WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services\AnalyticsQuery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class AnalyticsRestController {

	const SETTINGS_OPTION = 'aime_site_analytics_settings';

	/**
	 * Register REST routes.
	 */
	public function register_routes(): void {
		$ns = aime_rest_namespace();

		register_rest_route(
			$ns,
			'/analytics/overview',
			array(
				'methods'             => 'GET',
				'callback'            => array( $this, 'overview' ),
				'permission_callback' => array( $this, 'admin_permission' ),
				'args'                => array(
					'period' => array(
						'type'              => 'string',
						'default'           => 'today',
						'sanitize_callback' => 'sanitize_key',
					),
				),
			)
		);

		register_rest_route(
			$ns,
			'/analytics/settings',
			array(
				array(
					'methods'             => 'GET',
					'callback'            => array( $this, 'get_settings' ),
					'permission_callback' => array( $this, 'admin_permission' ),
				),
				array(
					'methods'             => 'POST',
					'callback'            => array( $this, 'save_settings' ),
					'permission_callback' => array( $this, 'admin_permission' ),
				),
			)
		);

		/**
		 * Allow external add-ons (e.g. AI Marketing Expert Pro) to register
		 * additional Site Analytics REST endpoints (Live, Yesterday, Cities, AI Insights).
		 *
		 * @param string                  $ns         REST namespace.
		 * @param AnalyticsRestController $controller Base controller instance.
		 */
		do_action( 'aime_analytics_register_routes', $ns, $this );
	}

	/**
	 * Admin capability check.
	 *
	 * @return bool
	 */
	public function admin_permission(): bool {
		return current_user_can( 'manage_options' );
	}

	/**
	 * Return saved module settings with defaults.
	 *
	 * @return array<string, mixed>
	 */
	public static function read_settings(): array {
		$saved = get_option( self::SETTINGS_OPTION, array() );
		if ( ! is_array( $saved ) ) {
			$saved = array();
		}

		return array(
			'ignore_admins'           => ! empty( $saved['ignore_admins'] ),
			'retention_days'          => max( 7, min( 365, (int) ( $saved['retention_days'] ?? 90 ) ) ),
			'enable_dashboard_widget' => ! isset( $saved['enable_dashboard_widget'] ) || ! empty( $saved['enable_dashboard_widget'] ),
		);
	}

	/**
	 * GET /analytics/overview
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return WP_REST_Response
	 */
	public function overview( WP_REST_Request $request ): WP_REST_Response {
		$period = sanitize_key( (string) ( $request->get_param( 'period' ) ?: 'today' ) );
		return new WP_REST_Response( AnalyticsQuery::get_overview( $period ), 200 );
	}

	/**
	 * GET /analytics/settings
	 *
	 * @return WP_REST_Response
	 */
	public function get_settings(): WP_REST_Response {
		return new WP_REST_Response( self::read_settings(), 200 );
	}

	/**
	 * POST /analytics/settings
	 *
	 * @param WP_REST_Request $request REST request.
	 * @return WP_REST_Response
	 */
	public function save_settings( WP_REST_Request $request ): WP_REST_Response {
		$params = $request->get_json_params();
		if ( ! is_array( $params ) ) {
			$params = $request->get_params();
		}

		$clean = array(
			'ignore_admins'           => ! empty( $params['ignore_admins'] ),
			'retention_days'          => max( 7, min( 365, (int) ( $params['retention_days'] ?? 90 ) ) ),
			'enable_dashboard_widget' => ! empty( $params['enable_dashboard_widget'] ),
		);

		update_option( self::SETTINGS_OPTION, $clean );

		return new WP_REST_Response(
			array(
				'settings' => $clean,
				'message'  => __( 'Site Analytics settings saved.', 'ai-marketing-expert' ),
			),
			200
		);
	}
}

<?php
/**
 * SEO Module — REST Controller (Central Dispatcher).
 *
 * Registers all REST routes for the SEO module by delegating
 * to individual domain controllers.
 *
 * @package WPSpace\AiMarketingExpert\Modules\Seo
 */

namespace WPSpace\AiMarketingExpert\Modules\Seo;

use WPSpace\AiMarketingExpert\Modules\Seo\Controllers;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class SeoRestController {

	/**
	 * REST namespace.
	 *
	 * @var string
	 */
	private string $ns;

	public function __construct() {
		$this->ns = aime_rest_namespace();
	}

	/**
	 * Register all SEO routes.
	 */
	public function register_routes(): void {
		$this->register_keyword_routes();
		$this->register_research_routes();
		$this->register_audit_routes();
		$this->register_settings_routes();
		$this->register_analytics_routes();
		do_action( 'aime_seo_register_routes', $this->ns, $this );
	}

	/* ── Permission callback ─────────────────────────────── */

	public function admin_permission(): bool|\WP_Error {
		if ( current_user_can( 'manage_options' ) ) {
			return true;
		}
		return new \WP_Error(
			'rest_forbidden',
			__( 'You do not have permission to access this resource.', 'ai-marketing-expert' ),
			array( 'status' => 403 )
		);
	}

	/* ── Keyword Routes (CRUD for keyword vault) ─────────── */

	private function register_keyword_routes(): void {
		$ctrl = new Controllers\KeywordController();

		register_rest_route( $this->ns, '/seo/keywords', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'index' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $ctrl, 'store' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
		) );

		register_rest_route( $this->ns, '/seo/keywords/(?P<id>\d+)', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'show' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'update' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => array( $ctrl, 'destroy' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
		) );

		register_rest_route( $this->ns, '/seo/keywords/bulk-delete', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'bulk_destroy' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );
	}

	/* ── AI Research Routes ───────────────────────────────── */

	private function register_research_routes(): void {
		$ctrl = new Controllers\ResearchController();

		register_rest_route( $this->ns, '/seo/research/keywords', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'keyword_research' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/research/niche-analysis', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'niche_analysis' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/research/competitor-gap', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'competitor_gap' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/research/content-brief', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'content_brief' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/research/usage', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'research_usage' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );
	}

	/* ── Topical Authority Map Routes ─────────────────────── */

	/* ── On-Page Audit Routes ─────────────────────────────── */

	private function register_audit_routes(): void {
		$ctrl = new Controllers\AuditController();

		register_rest_route( $this->ns, '/seo/audits', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'index' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
		) );

		register_rest_route( $this->ns, '/seo/audits/post-types', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'post_types' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/audits/posts', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'posts' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/audits/run', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'run_audit' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/audits/(?P<id>\d+)', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'show' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => array( $ctrl, 'destroy' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
		) );
	}

	/* ── Content Calendar Routes ──────────────────────────── */

	/* ── Backlink / Link Building Routes ──────────────────── */

	/* ── Rank Tracking Routes ─────────────────────────────── */

	/* ── Settings Routes ──────────────────────────────────── */

	private function register_settings_routes(): void {
		$ctrl = new Controllers\SettingsController();

		register_rest_route( $this->ns, '/seo/settings', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'get_settings' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'save_settings' ),
				'permission_callback' => array( $this, 'admin_permission' ),
			),
		) );
	}

	/* ── Analytics / Dashboard Routes ─────────────────────── */

	private function register_analytics_routes(): void {
		$ctrl = new Controllers\AnalyticsController();

		register_rest_route( $this->ns, '/seo/analytics/dashboard', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'dashboard' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/analytics/keyword-overview', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'keyword_overview' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );

		register_rest_route( $this->ns, '/seo/analytics/audit-trends', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'audit_trends' ),
			'permission_callback' => array( $this, 'admin_permission' ),
		) );
	}

	/* ── Automation Routes ────────────────────────────────── */

}

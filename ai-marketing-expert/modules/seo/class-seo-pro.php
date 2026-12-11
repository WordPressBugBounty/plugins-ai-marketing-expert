<?php
/**
 * SEO Analyzer Pro Extension Bootstrap.
 *
 * Registers Pro SEO REST routes, daily rank tracking cron, hourly SEO
 * automation cron, and automatic on-save post SEO automation.
 *
 * @package WPSpace\AiMarketingExpert\Modules\Seo
 */

namespace WPSpace\AiMarketingExpert\Modules\Seo;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class SeoPro {

	public static function init(): void {
		add_action( 'aime_seo_register_routes', array( __CLASS__, 'register_routes' ), 10, 2 );
		add_action( 'aime_seo_rank_check', array( __CLASS__, 'process_rank_checks' ) );
		add_action( 'aime_seo_automation_process', array( __CLASS__, 'process_automations' ) );
		add_action( 'save_post', array( __CLASS__, 'handle_post_save' ), 99, 2 );
		add_action( 'init', array( __CLASS__, 'ensure_cron_events' ), 20 );
	}

	public static function ensure_cron_events(): void {
		if ( ! wp_next_scheduled( 'aime_seo_rank_check' ) ) {
			wp_schedule_event( time(), 'daily', 'aime_seo_rank_check' );
		}
		if ( ! wp_next_scheduled( 'aime_seo_automation_process' ) ) {
			wp_schedule_event( time(), 'hourly', 'aime_seo_automation_process' );
		}
	}

	public static function register_routes( string $ns, $base_controller ): void {
		$perm = array( $base_controller, 'admin_permission' );
		$ctrl = new Controllers\TopicController();

		register_rest_route( $ns, '/seo/topics', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'index' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $ctrl, 'store' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/topics/(?P<id>\d+)', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'show' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'update' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => array( $ctrl, 'destroy' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/topics/generate-map', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'generate_map' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/topics/usage', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'topic_usage' ),
			'permission_callback' => $perm,
		) );

		// Topic links.
		register_rest_route( $ns, '/seo/topics/links', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'get_links' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $ctrl, 'store_link' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/topics/links/(?P<id>\d+)', array(
			'methods'             => \WP_REST_Server::DELETABLE,
			'callback'            => array( $ctrl, 'destroy_link' ),
			'permission_callback' => $perm,
		) );
		$ctrl = new Controllers\CalendarController();

		register_rest_route( $ns, '/seo/calendar', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'index' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $ctrl, 'store' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/calendar/(?P<id>\d+)', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'show' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'update' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => array( $ctrl, 'destroy' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/calendar/generate', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'generate_calendar' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/calendar/usage', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'calendar_usage' ),
			'permission_callback' => $perm,
		) );
		$ctrl = new Controllers\BacklinkController();

		register_rest_route( $ns, '/seo/backlinks', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'index' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::CREATABLE,
				'callback'            => array( $ctrl, 'store' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/backlinks/(?P<id>\d+)', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'show' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'update' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::DELETABLE,
				'callback'            => array( $ctrl, 'destroy' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/backlinks/generate-outreach', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'generate_outreach' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/backlinks/usage', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'backlink_usage' ),
			'permission_callback' => $perm,
		) );
		$ctrl = new Controllers\RankController();

		register_rest_route( $ns, '/seo/rank/history', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'history' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/rank/check', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'manual_check' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/rank/bulk-check', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'bulk_check' ),
			'permission_callback' => $perm,
		) );
		$ctrl = new Controllers\AutomationController();

		register_rest_route( $ns, '/seo/automation/settings', array(
			array(
				'methods'             => \WP_REST_Server::READABLE,
				'callback'            => array( $ctrl, 'get_settings' ),
				'permission_callback' => $perm,
			),
			array(
				'methods'             => \WP_REST_Server::EDITABLE,
				'callback'            => array( $ctrl, 'save_settings' ),
				'permission_callback' => $perm,
			),
		) );

		register_rest_route( $ns, '/seo/automation/log', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'get_log' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/automation/internal-links', array(
			'methods'             => \WP_REST_Server::READABLE,
			'callback'            => array( $ctrl, 'get_internal_link_suggestions' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/automation/internal-links/dismiss', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'dismiss_internal_link_suggestion' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/automation/internal-links/apply', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'apply_internal_link_suggestion' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/automation/log/clear', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'clear_log' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/seo/automation/run', array(
			'methods'             => \WP_REST_Server::CREATABLE,
			'callback'            => array( $ctrl, 'run_task' ),
			'permission_callback' => $perm,
		) );

	}

	public static function process_rank_checks(): void {
		$settings = get_option( 'aime_seo_settings', array() );
		if ( empty( $settings['auto_rank_check'] ) ) {
			return;
		}

		$service = new Services\RankTrackerService();
		$service->process_daily_checks();

	}

	public static function process_automations(): void {
		$service = new Services\AutomationService();
		$service->process_scheduled_tasks();

	}

	public static function handle_post_save( int $post_id, \WP_Post $post ): void {
		if ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) {
			return;
		}
		if ( wp_is_post_revision( $post_id ) ) {
			return;
		}
		if ( $post->post_status !== 'publish' ) {
			return;
		}
		if ( ! in_array( $post->post_type, array( 'post', 'page' ), true ) ) {
			return;
		}

		$service = new Services\AutomationService();
		$service->handle_post_publish( $post_id, $post );

	}
}

<?php
/**
 * Email Marketing Pro Extension Bootstrap.
 *
 * @package WPSpace\AiMarketingExpert\Modules\EmailMarketing
 */

// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

namespace WPSpace\AiMarketingExpert\Modules\EmailMarketing;

use WPSpace\AiMarketingExpert\ImapBounceService;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Controllers\EmailProController;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Controllers\FunnelController;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Services\AdvancedEmailValidator;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Services\CloudEspSyncService;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Services\FunnelProcessor;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EmailMarketingPro {

	public static function init(): void {
		add_action( 'aime_email_register_routes', array( __CLASS__, 'register_routes' ), 10, 2 );
		add_action( 'aime_process_automations', array( __CLASS__, 'handle_automations' ) );
		add_action( 'aime_email_automation_trigger', array( __CLASS__, 'handle_automation_trigger' ), 10, 3 );

		add_action( 'aime_b2b_lead_autopilot_daily', array( __CLASS__, 'run_b2b_lead_autopilot' ) );
		add_action( 'aime_sync_esp_bounces', array( __CLASS__, 'run_sync_esp_bounces' ) );
		add_action( 'aime_process_bounce_mailbox', array( ImapBounceService::class, 'process_mailbox' ) );
		add_action( 'aime_daily_cleanup', array( __CLASS__, 'daily_bounce_cleanup' ) );
		add_action( 'init', array( __CLASS__, 'ensure_cron_events' ), 20 );

		add_filter( 'aime_validate_email_advanced', array( AdvancedEmailValidator::class, 'filter_validate' ), 10, 4 );
		add_filter( 'aime_is_suspicious_import_identity', array( __CLASS__, 'filter_suspicious_identity' ), 10, 2 );
		add_filter( 'aime_email_has_mailable_domain', array( __CLASS__, 'filter_has_mailable_domain' ), 10, 2 );

		add_filter( 'aime_email_resolve_smart_segment_ids', array( __CLASS__, 'filter_smart_segment_ids' ), 10, 2 );
		add_filter( 'aime_email_slice_audience_ids', array( __CLASS__, 'filter_slice_audience_ids' ), 10, 2 );
		add_filter( 'aime_email_slice_audience_count', array( __CLASS__, 'filter_slice_audience_count' ), 10, 2 );

		add_filter( 'aime_email_tracking_base_url', array( __CLASS__, 'filter_tracking_base_url' ) );
		add_filter( 'aime_test_imap_connection', array( __CLASS__, 'filter_test_imap_connection' ), 10, 2 );
	}

	public static function ensure_cron_events(): void {
		if ( ! wp_next_scheduled( 'aime_b2b_lead_autopilot_daily' ) ) {
			wp_schedule_event( time(), 'daily', 'aime_b2b_lead_autopilot_daily' );
		}
		if ( ! wp_next_scheduled( 'aime_sync_esp_bounces' ) ) {
			wp_schedule_event( time(), 'daily', 'aime_sync_esp_bounces' );
		}
	}

	public static function register_routes( string $ns, $base_controller ): void {
		$perm   = array( $base_controller, 'admin_permission' );
		$pro    = new EmailProController();
		$funnel = new FunnelController();

		register_rest_route( $ns, '/email/deliverability/settings', array(
			'methods'             => 'GET',
			'callback'            => array( $pro, 'get_deliverability_settings' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/deliverability/settings', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'save_deliverability_settings' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/deliverability/test-imap', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'test_imap_endpoint' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/deliverability/sync-esp', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'sync_esp_endpoint' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/email/leads/quota', array(
			'methods'             => 'GET',
			'callback'            => array( $pro, 'get_lead_quota_endpoint' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/search', array(
			'methods'             => array( 'GET', 'POST' ),
			'callback'            => array( $pro, 'search_leads' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/import', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'import_leads' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/autopilot', array(
			'methods'             => 'GET',
			'callback'            => array( $pro, 'get_autopilot_config' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/autopilot', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'save_autopilot_config' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/autopilot/run', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'run_autopilot' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/leads/autopilot/reset-pointer', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'reset_autopilot_pointer' ),
			'permission_callback' => $perm,
		) );

		register_rest_route( $ns, '/email/campaigns/(?P<id>\d+)/variant', array(
			'methods'             => 'POST',
			'callback'            => array( $pro, 'create_variant' ),
			'permission_callback' => $perm,
		) );
		register_rest_route( $ns, '/email/ai/ab-test-analysis/(?P<id>\d+)', array(
			'methods'             => 'GET',
			'callback'            => array( $pro, 'ab_test_analysis' ),
			'permission_callback' => $perm,
		) );


		// GET /email/automations
		register_rest_route( $ns, '/email/automations', array(
			'methods'             => 'GET',
			'callback'            => array( $funnel, 'index' ),
			'permission_callback' => $perm,
			'args'                => array(
				'page'    => array( 'type' => 'integer', 'default' => 1 ),
				'per_page' => array( 'type' => 'integer', 'default' => 20 ),
				'status'  => array( 'type' => 'string', 'default' => '' ),
			),
		) );

		// POST /email/automations
		register_rest_route( $ns, '/email/automations', array(
			'methods'             => 'POST',
			'callback'            => array( $funnel, 'store' ),
			'permission_callback' => $perm,
			'args'                => array(
				'title' => array( 'type' => 'string', 'required' => true ),
			),
		) );

		// GET /email/automations/{id}
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)', array(
			'methods'             => 'GET',
			'callback'            => array( $funnel, 'show' ),
			'permission_callback' => $perm,
		) );

		// PUT /email/automations/{id}
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)', array(
			'methods'             => 'PUT',
			'callback'            => array( $funnel, 'update' ),
			'permission_callback' => $perm,
		) );

		// DELETE /email/automations/{id}
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)', array(
			'methods'             => 'DELETE',
			'callback'            => array( $funnel, 'destroy' ),
			'permission_callback' => $perm,
		) );

		// POST /email/automations/{id}/duplicate
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)/duplicate', array(
			'methods'             => 'POST',
			'callback'            => array( $funnel, 'duplicate' ),
			'permission_callback' => $perm,
		) );

		// PUT /email/automations/{id}/sequences
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)/sequences', array(
			'methods'             => 'PUT',
			'callback'            => array( $funnel, 'save_sequences' ),
			'permission_callback' => $perm,
			'args'                => array(
				'sequences' => array( 'type' => 'array', 'required' => true ),
			),
		) );

		// GET /email/automations/{id}/subscribers
		register_rest_route( $ns, '/email/automations/(?P<id>\d+)/subscribers', array(
			'methods'             => 'GET',
			'callback'            => array( $funnel, 'get_subscribers' ),
			'permission_callback' => $perm,
		) );

		// GET /email/automations/triggers
		register_rest_route( $ns, '/email/automations/triggers', array(
			'methods'             => 'GET',
			'callback'            => array( $funnel, 'get_triggers' ),
			'permission_callback' => $perm,
		) );

		// GET /email/automations/actions
		register_rest_route( $ns, '/email/automations/actions', array(
			'methods'             => 'GET',
			'callback'            => array( $funnel, 'get_actions' ),
			'permission_callback' => $perm,
		) );
	}

	public static function handle_automations(): void {
		if ( get_transient( 'aime_automations_lock' ) ) {
			return;
		}
		set_transient( 'aime_automations_lock', 1, 55 );
		try {
			( new FunnelProcessor() )->followUpActions();
		} finally {
			delete_transient( 'aime_automations_lock' );
		}
	}

	public static function handle_automation_trigger( string $trigger_name, int $subscriber_id, array $context = array() ): void {
		global $wpdb;
		$table   = $wpdb->prefix . 'aime_funnels';
		$funnels = $wpdb->get_results(
			$wpdb->prepare( "SELECT * FROM %i WHERE trigger_name = %s AND status = 'published'", $table, $trigger_name )
		);
		if ( empty( $funnels ) ) {
			return;
		}

		$processor = new FunnelProcessor();
		foreach ( $funnels as $funnel ) {
			$settings = json_decode( $funnel->settings ?: '{}', true ) ?: array();
			if ( ! empty( $settings['list_id'] ) && isset( $context['list_id'] ) && (int) $settings['list_id'] !== (int) $context['list_id'] ) {
				continue;
			}
			if ( ! empty( $settings['tag_id'] ) && isset( $context['tag_id'] ) && (int) $settings['tag_id'] !== (int) $context['tag_id'] ) {
				continue;
			}
			$processor->startFunnelSequence( $funnel, $subscriber_id, $context );
		}
	}

	public static function run_b2b_lead_autopilot(): void {
		( new EmailProController() )->run_scheduled_autopilot();
	}

	public static function run_sync_esp_bounces(): void {
		CloudEspSyncService::sync_all();
	}

	public static function daily_bounce_cleanup(): void {
		if ( class_exists( ImapBounceService::class ) ) {
			ImapBounceService::process_all_mailboxes();
		}
	}

	public static function filter_suspicious_identity( bool $flag, string $identity ): bool {
		return AdvancedEmailValidator::is_suspicious_import_identity( $identity );
	}

	public static function filter_has_mailable_domain( bool $flag, string $domain ): bool {
		return AdvancedEmailValidator::has_mailable_domain( $domain );
	}

	public static function filter_slice_audience_ids( array $subscriber_ids, array $settings ): array {
		$offset = isset( $settings['audience_offset'] ) ? max( 0, (int) $settings['audience_offset'] ) : 0;
		$limit  = isset( $settings['audience_limit'] ) ? max( 0, (int) $settings['audience_limit'] ) : 0;
		if ( $offset > 0 || $limit > 0 ) {
			return array_slice( $subscriber_ids, $offset, $limit > 0 ? $limit : null );
		}
		return $subscriber_ids;
	}

	public static function filter_slice_audience_count( int $total, array $settings ): int {
		$offset = isset( $settings['audience_offset'] ) ? max( 0, (int) $settings['audience_offset'] ) : 0;
		$limit  = isset( $settings['audience_limit'] ) ? max( 0, (int) $settings['audience_limit'] ) : 0;
		if ( $offset > 0 || $limit > 0 ) {
			$total = max( 0, $total - $offset );
			if ( $limit > 0 ) {
				$total = min( $total, $limit );
			}
		}
		return $total;
	}

	public static function filter_tracking_base_url( string $base ): string {
		$custom = trim( (string) get_option( 'aime_custom_tracking_domain', '' ) );
		if ( '' !== $custom ) {
			if ( ! preg_match( '#^https?://#i', $custom ) ) {
				$custom = 'https://' . $custom;
			}
			if ( filter_var( $custom, FILTER_VALIDATE_URL ) ) {
				return untrailingslashit( $custom );
			}
		}
		return $base;
	}

	public static function filter_test_imap_connection( $result, array $params ) {
		return ImapBounceService::test_connection( $params );
	}

	public static function filter_smart_segment_ids( $ids, $segment ): array {
		if ( is_string( $segment ) ) {
			$segment = array( 'type' => $segment );
		}
		if ( ! is_array( $segment ) ) {
			return array();
		}
		return self::resolve_engagement_segment( $segment );
	}

public static function resolve_engagement_segment( array $segment ): array {
		global $wpdb;
		$p = $wpdb->prefix;
		$subscribers_table = $p . 'aime_subscribers';
		$metrics_table     = $p . 'aime_campaign_url_metrics';

		$type  = sanitize_key( $segment['type'] ?? '' );
		$days  = min( 365, max( 1, absint( $segment['days'] ?? 90 ) ) );
		$limit = min( 5000, max( 1, absint( $segment['limit'] ?? 500 ) ) );
		$since = gmdate( 'Y-m-d H:i:s', time() - ( $days * DAY_IN_SECONDS ) );

		if ( ! in_array( $type, array( 'top_openers', 'top_clickers', 'most_engaged' ), true ) ) {
			return array();
		}

		if ( 'top_openers' === $type ) {
			return array_map( 'absint', $wpdb->get_col( $wpdb->prepare(
				"SELECT s.id
				 FROM %i s
				 INNER JOIN %i m ON m.subscriber_id = s.id
				 WHERE s.status = 'subscribed' AND m.type = 'open' AND m.created_at >= %s
				 GROUP BY s.id
				 ORDER BY SUM(CASE WHEN m.type = 'open' THEN m.counter ELSE 0 END) DESC, MAX(m.created_at) DESC, s.id DESC
				 LIMIT %d",
				$subscribers_table,
				$metrics_table,
				$since,
				$limit
				) ) );
		} elseif ( 'top_clickers' === $type ) {
			return array_map( 'absint', $wpdb->get_col( $wpdb->prepare(
				"SELECT s.id
				 FROM %i s
				 INNER JOIN %i m ON m.subscriber_id = s.id
				 WHERE s.status = 'subscribed' AND m.type = 'click' AND m.created_at >= %s
				 GROUP BY s.id
				 ORDER BY SUM(CASE WHEN m.type = 'click' THEN m.counter ELSE 0 END) DESC, MAX(m.created_at) DESC, s.id DESC
				 LIMIT %d",
				$subscribers_table,
				$metrics_table,
				$since,
				$limit
				) ) );
		} else {
			return array_map( 'absint', $wpdb->get_col( $wpdb->prepare(
				"SELECT s.id
				 FROM %i s
				 INNER JOIN %i m ON m.subscriber_id = s.id
				 WHERE s.status = 'subscribed' AND m.type IN ('open','click') AND m.created_at >= %s
				 GROUP BY s.id
				 ORDER BY (SUM(CASE WHEN m.type = 'open' THEN m.counter ELSE 0 END) + (SUM(CASE WHEN m.type = 'click' THEN m.counter ELSE 0 END) * 3)) DESC, MAX(m.created_at) DESC, s.id DESC
				 LIMIT %d",
				$subscribers_table,
				$metrics_table,
				$since,
				$limit
				) ) );
		}
	}
}

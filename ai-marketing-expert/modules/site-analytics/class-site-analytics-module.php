<?php
/**
 * Site Analytics Module — Privacy-first cookieless visitor & traffic analytics.
 *
 * @package WPSpace\AiMarketingExpert\Modules\SiteAnalytics
 */

namespace WPSpace\AiMarketingExpert\Modules\SiteAnalytics;

use WPSpace\AiMarketingExpert\Module;
use WPSpace\AiMarketingExpert\ModuleManager;
use WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services\GeoService;
use WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services\AnalyticsQuery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class SiteAnalyticsModule extends Module {

	const CLEANUP_HOOK = 'aime_site_analytics_daily_cleanup';

	public function get_id(): string {
		return 'site-analytics';
	}

	public function get_name(): string {
		return __( 'Site Analytics', 'ai-marketing-expert' );
	}

	public function get_description(): string {
		return __( 'Lightweight, privacy-first visitor analytics with top pages, referrers, and country breakdown.', 'ai-marketing-expert' );
	}

	public function get_icon(): string {
		return 'chart-area';
	}

	public function get_version(): string {
		return '1.0.0';
	}

	public function init(): void {
		$this->maybe_create_tables();

		// Frontend lightweight tracker.
		add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_tracker' ) );

		// AJAX endpoints for recording visits and duration pings.
		add_action( 'wp_ajax_aime_analytics_hit', array( $this, 'record_hit' ) );
		add_action( 'wp_ajax_nopriv_aime_analytics_hit', array( $this, 'record_hit' ) );
		add_action( 'wp_ajax_aime_analytics_ping', array( $this, 'record_ping' ) );
		add_action( 'wp_ajax_nopriv_aime_analytics_ping', array( $this, 'record_ping' ) );

		// Daily retention cleanup.
		add_action( self::CLEANUP_HOOK, array( $this, 'cleanup_old_records' ) );
		if ( ! wp_next_scheduled( self::CLEANUP_HOOK ) ) {
			wp_schedule_event( time() + HOUR_IN_SECONDS, 'daily', self::CLEANUP_HOOK );
		}

		// Optional WP Dashboard summary widget.
		if ( is_admin() ) {
			add_action( 'wp_dashboard_setup', array( $this, 'register_dashboard_widget' ) );
			add_action( 'admin_enqueue_scripts', array( $this, 'enqueue_dashboard_widget_assets' ) );
		}
	}

	public function register_routes(): void {
		$controller = new AnalyticsRestController();
		$controller->register_routes();
	}

	public function create_tables( string $charset_collate = '' ): void {
		global $wpdb;
		require_once ABSPATH . 'wp-admin/includes/upgrade.php';

		if ( '' === $charset_collate ) {
			$charset_collate = $wpdb->get_charset_collate();
		}
		$hits_table = AnalyticsQuery::hits_table();

		$sql = "CREATE TABLE {$hits_table} (
			id bigint(20) unsigned NOT NULL AUTO_INCREMENT,
			visitor_hash varchar(64) NOT NULL,
			session_id varchar(64) NOT NULL,
			page_url varchar(2083) NOT NULL,
			page_title varchar(255) DEFAULT '',
			referrer_host varchar(255) DEFAULT '',
			country_code varchar(2) DEFAULT 'XX',
			duration smallint(5) unsigned DEFAULT 0,
			created_at datetime NOT NULL DEFAULT CURRENT_TIMESTAMP,
			PRIMARY KEY  (id),
			KEY visitor_hash (visitor_hash),
			KEY created_at (created_at),
			KEY country_code (country_code),
			KEY referrer_host (referrer_host)
		) {$charset_collate};";

		dbDelta( $sql );
		update_option( 'aime_site_analytics_db_ver', '1.0.0' );
	}

	private function maybe_create_tables(): void {
		if ( '1.0.0' !== get_option( 'aime_site_analytics_db_ver', '' ) ) {
			$this->create_tables();
		}
	}

	public function get_dashboard_stats(): array {
		$today = AnalyticsQuery::get_overview( 'today' );
		return array(
			'today_visitors'  => (int) ( $today['summary']['visitors'] ?? 0 ),
			'today_pageviews' => (int) ( $today['summary']['pageviews'] ?? 0 ),
			'avg_duration'    => (int) ( $today['summary']['avg_duration'] ?? 0 ),
		);
	}

	/**
	 * Enqueue the <3KB deferred frontend tracker script.
	 */
	public function enqueue_tracker(): void {
		if ( is_feed() || is_trackback() || is_robots() || is_preview() ) {
			return;
		}

		$settings = AnalyticsRestController::read_settings();
		if ( ! empty( $settings['ignore_admins'] ) && current_user_can( 'manage_options' ) ) {
			return;
		}

		$script_path = AIME_PLUGIN_DIR . 'assets/js/site-analytics-tracker.js';
		if ( ! file_exists( $script_path ) ) {
			return;
		}

		wp_enqueue_script(
			'aime-site-analytics-tracker',
			AIME_PLUGIN_URL . 'assets/js/site-analytics-tracker.js',
			array(),
			(string) filemtime( $script_path ),
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);

		wp_localize_script(
			'aime-site-analytics-tracker',
			'aimeAnalyticsConfig',
			array(
				'ajaxUrl' => admin_url( 'admin-ajax.php' ),
				'nonce'   => wp_create_nonce( 'aime_analytics_track' ),
				'title'   => wp_get_document_title(),
			)
		);
	}

	/**
	 * AJAX: Record initial page hit.
	 */
	public function record_hit(): void {
		check_ajax_referer( 'aime_analytics_track', 'nonce', false );

		if ( $this->is_bot() ) {
			wp_send_json_error( array( 'message' => 'bot_ignored' ) );
		}

		global $wpdb;
		$table        = AnalyticsQuery::hits_table();
		$visitor_hash = $this->get_visitor_hash();
		$session_id   = isset( $_POST['session_id'] ) ? sanitize_text_field( wp_unslash( $_POST['session_id'] ) ) : wp_generate_password( 24, false );
		$page_url     = isset( $_POST['page_url'] ) ? esc_url_raw( wp_unslash( $_POST['page_url'] ) ) : home_url();
		$page_title   = isset( $_POST['page_title'] ) ? sanitize_text_field( wp_unslash( $_POST['page_title'] ) ) : '';
		$referrer_raw = isset( $_POST['referrer'] ) ? esc_url_raw( wp_unslash( $_POST['referrer'] ) ) : '';
		$referrer     = $this->clean_referrer( $referrer_raw );
		$country_code = GeoService::detect_country_code();
		$now          = current_time( 'mysql', 1 );

		if ( mb_strlen( $page_title ) > 250 ) {
			$page_title = mb_substr( $page_title, 0, 250 ) . '...';
		}

		$wpdb->insert(
			$table,
			array(
				'visitor_hash'  => $visitor_hash,
				'session_id'    => $session_id,
				'page_url'      => $page_url,
				'page_title'    => $page_title,
				'referrer_host' => $referrer,
				'country_code'  => $country_code,
				'duration'      => 0,
				'created_at'    => $now,
			),
			array( '%s', '%s', '%s', '%s', '%s', '%s', '%d', '%s' )
		);

		$hit_id = (int) $wpdb->insert_id;

		/**
		 * Fires after a page hit is recorded so Pro add-ons can track live sessions & city geo.
		 */
		do_action( 'aime_analytics_hit_recorded', $hit_id, $visitor_hash, $page_url, $page_title, $country_code, $now );

		wp_send_json_success(
			array(
				'hit_id'     => $hit_id,
				'session_id' => $session_id,
			)
		);
	}

	/**
	 * AJAX: Record duration ping.
	 */
	public function record_ping(): void {
		check_ajax_referer( 'aime_analytics_track', 'nonce', false );

		global $wpdb;
		$table        = AnalyticsQuery::hits_table();
		$hit_id       = isset( $_POST['hit_id'] ) ? absint( $_POST['hit_id'] ) : 0;
		$duration     = isset( $_POST['duration'] ) ? min( 3600, max( 0, (int) $_POST['duration'] ) ) : 0;
		$page_url     = isset( $_POST['page_url'] ) ? esc_url_raw( wp_unslash( $_POST['page_url'] ) ) : '';
		$visitor_hash = $this->get_visitor_hash();
		$now          = current_time( 'mysql', 1 );

		if ( $hit_id > 0 ) {
			$wpdb->update(
				$table,
				array( 'duration' => $duration ),
				array(
					'id'           => $hit_id,
					'visitor_hash' => $visitor_hash,
				),
				array( '%d' ),
				array( '%d', '%s' )
			);
		}

		do_action( 'aime_analytics_ping_recorded', $hit_id, $visitor_hash, $page_url, $duration, $now );

		wp_send_json_success( array( 'status' => 'ok' ) );
	}

	/**
	 * Purge hits older than configured retention window.
	 */
	public function cleanup_old_records(): void {
		global $wpdb;
		$settings = AnalyticsRestController::read_settings();
		$days     = max( 7, (int) $settings['retention_days'] );
		$table    = AnalyticsQuery::hits_table();

		$wpdb->query(
			$wpdb->prepare(
				'DELETE FROM %i WHERE created_at < DATE_SUB( %s, INTERVAL %d DAY )',
				$table,
				current_time( 'mysql', 1 ),
				$days
			)
		);

		do_action( 'aime_analytics_cleanup', $days );
	}

	/**
	 * Enqueue assets for the WP Dashboard Site Analytics widget (index.php only).
	 *
	 * @param string $hook Current admin page hook.
	 */
	public function enqueue_dashboard_widget_assets( string $hook ): void {
		if ( 'index.php' !== $hook || ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$settings = AnalyticsRestController::read_settings();
		if ( empty( $settings['enable_dashboard_widget'] ) ) {
			return;
		}

		$css_path = AIME_PLUGIN_DIR . 'assets/css/site-analytics-widget.css';
		$js_path  = AIME_PLUGIN_DIR . 'assets/js/site-analytics-widget.js';

		if ( file_exists( $css_path ) ) {
			wp_enqueue_style(
				'aime-site-analytics-widget',
				AIME_PLUGIN_URL . 'assets/css/site-analytics-widget.css',
				array(),
				(string) filemtime( $css_path )
			);
		}
		if ( file_exists( $js_path ) ) {
			wp_enqueue_script(
				'aime-site-analytics-widget',
				AIME_PLUGIN_URL . 'assets/js/site-analytics-widget.js',
				array(),
				(string) filemtime( $js_path ),
				true
			);

			$widget_cfg = apply_filters(
				'aime_analytics_widget_config',
				array(
					'restBase'      => rest_url( aime_rest_namespace() ),
					'nonce'         => wp_create_nonce( 'wp_rest' ),
					'fullUrl'       => admin_url( 'admin.php?page=ai-marketing-expert-analytics' ),
					'livePromoUrl'  => admin_url( 'admin.php?page=ai-marketing-expert-analytics#live' ),
					'showLivePill'  => false,
					'citiesEnabled' => false,
					'initialData'   => AnalyticsQuery::get_overview( 'today' ),
					'periods'       => array(
						array( 'key' => 'today', 'label' => __( 'Today', 'ai-marketing-expert' ) ),
						array( 'key' => '3days', 'label' => __( '3D', 'ai-marketing-expert' ) ),
						array( 'key' => '7days', 'label' => __( '7D', 'ai-marketing-expert' ) ),
						array( 'key' => '30days', 'label' => __( '30D', 'ai-marketing-expert' ) ),
					),
				)
			);

			wp_localize_script( 'aime-site-analytics-widget', 'aimeAnalyticsWidget', $widget_cfg );
		}
	}

	/**
	 * Register compact WP Dashboard summary widget.
	 */
	public function register_dashboard_widget(): void {
		if ( ! current_user_can( 'manage_options' ) ) {
			return;
		}
		$settings = AnalyticsRestController::read_settings();
		if ( empty( $settings['enable_dashboard_widget'] ) ) {
			return;
		}
		$branding     = apply_filters( 'aime_admin_branding', array( 'plugin_name' => '' ) );
		$brand_prefix = ! empty( $branding['plugin_name'] )
			? (string) $branding['plugin_name']
			: __( 'AI Marketing Expert', 'ai-marketing-expert' );

		wp_add_dashboard_widget(
			'aime_site_analytics_widget',
			sprintf(
				/* translators: %s: Plugin brand name */
				__( '%s — Instant Analytics', 'ai-marketing-expert' ),
				$brand_prefix
			),
			array( $this, 'render_dashboard_widget' ),
			null,
			null,
			'normal',
			'high'
		);
	}

	/**
	 * Render WP Dashboard interactive analytics widget container.
	 */
	public function render_dashboard_widget(): void {
		echo '<div id="aime-sa-dashboard-widget"><div class="aime-dw-empty">' . esc_html__( 'Loading Instant Analytics...', 'ai-marketing-expert' ) . '</div></div>';
	}

	private function get_visitor_hash(): string {
		$ip   = ! empty( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : '127.0.0.1';
		$ua   = ! empty( $_SERVER['HTTP_USER_AGENT'] ) ? sanitize_text_field( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ) : 'unknown';
		$salt = defined( 'NONCE_SALT' ) ? NONCE_SALT : 'aime_sa_salt';
		return hash( 'sha256', $ip . '|' . $ua . '|' . gmdate( 'Y-m-d' ) . '|' . $salt );
	}

	private function clean_referrer( string $referrer ): string {
		if ( '' === $referrer ) {
			return 'direct';
		}
		$host = wp_parse_url( $referrer, PHP_URL_HOST );
		if ( empty( $host ) ) {
			return 'direct';
		}
		$site_host = wp_parse_url( home_url(), PHP_URL_HOST );
		if ( $host === $site_host ) {
			return 'direct';
		}
		return strtolower( (string) preg_replace( '/^www\./i', '', $host ) );
	}

	private function is_bot(): bool {
		if ( empty( $_SERVER['HTTP_USER_AGENT'] ) ) {
			return true;
		}
		$ua   = strtolower( sanitize_text_field( wp_unslash( $_SERVER['HTTP_USER_AGENT'] ) ) );
		$bots = array(
			'bot', 'crawl', 'spider', 'slurp', 'googlebot', 'bingbot',
			'yandex', 'duckduckbot', 'baiduspider', 'headless', 'lighthouse',
			'pingdom', 'uptime', 'curl', 'wget', 'python-requests', 'postman',
		);
		foreach ( $bots as $b ) {
			if ( false !== strpos( $ua, $b ) ) {
				return true;
			}
		}
		return false;
	}
}

add_action(
	'aime_load_module_site-analytics',
	static function ( ModuleManager $manager ) {
		$manager->register( new SiteAnalyticsModule() );
	}
);

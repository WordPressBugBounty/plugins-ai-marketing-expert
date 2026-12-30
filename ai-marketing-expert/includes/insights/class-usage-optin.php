<?php
/**
 * Appsero-Standard Opt-In Usage Tracking (Strictly Safer for WP.org Guideline #7).
 *
 * Strict compliance rules:
 * - Default OFF. Zero bytes are ever sent upon plugin activation.
 * - Clicking "No thanks" or "×" sends ZERO data (not even a skip ping) and
 *   silences the notice for 365 days (1 full year).
 * - Data is transmitted ONLY after an administrator explicitly clicks "Allow"
 *   (or enables the toggle under Settings → General).
 * - No IP addresses, API keys, SMTP passwords, subscribers, chat logs, or list
 *   of installed plugin names are ever collected.
 * - Expandable "(what we collect)" disclosure and Privacy Policy link are shown
 *   right inside the notice, and consent can be revoked anytime in Settings.
 * - Once opted in, syncs at most once every 30 days (or on plugin version change).
 *
 * @package WPSpace\AiMarketingExpert\Insights
 */

namespace WPSpace\AiMarketingExpert\Insights;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class UsageOptIn {

	/**
	 * Option keys.
	 */
	public const STATUS_OPTION          = 'aime_usage_optin_status';          // '', 'allowed', or 'declined'.
	public const DISMISSED_UNTIL_OPTION = 'aime_usage_optin_dismissed_until'; // Unix timestamp (365d snooze on No thanks / ×).
	public const CONSENT_AT_OPTION      = 'aime_usage_optin_consent_at';      // ISO-8601 UTC timestamp.
	public const LAST_SEND_OPTION       = 'aime_usage_optin_last_send';       // Unix timestamp.
	public const LAST_VERSION_OPTION    = 'aime_usage_optin_last_version';    // Last synced AIME_VERSION.

	/**
	 * Silence duration after "No thanks" or close (×) button: 1 year (365 days).
	 */
	private const DISMISS_DAYS = 365;

	/**
	 * Background sync interval while opted in: once every 30 days.
	 */
	private const SYNC_INTERVAL_DAYS = 30;

	/**
	 * AJAX action & nonce name.
	 */
	private const AJAX_ACTION = 'aime_usage_optin_action';

	/**
	 * Default HTTPS receiver endpoint on wpthemespace.com.
	 */
	private const DEFAULT_ENDPOINT = 'https://wpthemespace.com/wp-json/wpts-insights/v1/opt-in';

	/**
	 * Privacy policy URL.
	 */
	private const PRIVACY_URL = 'https://wpthemespace.com/privacy-policy/';

	/**
	 * Register hooks.
	 */
	public static function init(): void {
		add_action( 'aime_daily_cleanup', array( __CLASS__, 'maybe_sync' ) );

		if ( is_admin() ) {
			add_action( 'admin_notices', array( __CLASS__, 'render' ) );
			add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
			add_action( 'wp_ajax_' . self::AJAX_ACTION, array( __CLASS__, 'handle_action' ) );
		}
	}

	/**
	 * Whether the site administrator has explicitly opted in.
	 */
	public static function is_allowed(): bool {
		return 'allowed' === (string) get_option( self::STATUS_OPTION, '' );
	}

	/**
	 * Update consent state (used by both the admin notice and Settings toggle).
	 *
	 * @param bool $allow Whether to opt in (true) or opt out / decline (false).
	 */
	public static function set_consent( bool $allow ): void {
		if ( $allow ) {
			$was_allowed = self::is_allowed();
			update_option( self::STATUS_OPTION, 'allowed', false );
			delete_option( self::DISMISSED_UNTIL_OPTION );

			if ( ! get_option( self::CONSENT_AT_OPTION ) ) {
				update_option( self::CONSENT_AT_OPTION, gmdate( 'c' ), false );
			}

			if ( ! $was_allowed ) {
				self::send_snapshot( 'active' );
			}
			return;
		}

		$was_allowed = self::is_allowed();
		update_option( self::STATUS_OPTION, 'declined', false );
		update_option( self::DISMISSED_UNTIL_OPTION, time() + ( self::DISMISS_DAYS * DAY_IN_SECONDS ), false );

		// Notify the server ONLY if the user had previously opted in so their row
		// can be marked opted_out. Users who never opted in transmit ZERO bytes.
		if ( $was_allowed ) {
			self::send_optout_ping();
		}
	}

	/**
	 * Whether the opt-in admin notice should currently be displayed.
	 */
	public static function should_display(): bool {
		if ( ! current_user_can( 'manage_options' ) ) {
			return false;
		}

		/**
		 * Allow add-ons or site owners to hide the usage tracking opt-in notice.
		 *
		 * @param bool $show Whether to display the notice.
		 */
		if ( ! apply_filters( 'aime_show_usage_optin_notice', true ) ) {
			return false;
		}

		$branding = apply_filters(
			'aime_admin_branding',
			array(
				'hide_external_links' => false,
			)
		);
		if ( ! empty( $branding['hide_external_links'] ) ) {
			return false;
		}

		$status = (string) get_option( self::STATUS_OPTION, '' );
		if ( 'allowed' === $status ) {
			return false;
		}

		$dismissed_until = (int) get_option( self::DISMISSED_UNTIL_OPTION, 0 );
		if ( $dismissed_until > time() ) {
			return false;
		}

		return true;
	}

	/**
	 * Attach scoped styles and JS via core WordPress handles (no raw inline tags).
	 */
	public static function enqueue_assets(): void {
		if ( ! self::should_display() ) {
			return;
		}

		$css = '
.aime-optin-notice {
	background: #ffffff !important;
	border: 1px solid #e2e8f0 !important;
	border-left: 4px solid #2563eb !important;
	border-radius: 8px;
	padding: 12px 18px !important;
	box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}
.aime-optin-notice__title {
	margin: 0 0 3px;
	font-size: 13.5px;
	font-weight: 700;
	color: #0f172a;
	line-height: 1.35;
}
.aime-optin-notice__desc {
	margin: 0 0 10px;
	font-size: 13px;
	color: #475569;
	line-height: 1.5;
}
.notice.aime-optin-notice a.aime-optin-notice__toggle,
.notice.aime-optin-notice a.aime-optin-notice__toggle:hover,
.notice.aime-optin-notice a.aime-optin-notice__toggle:focus {
	color: #2271b1 !important;
	text-decoration: none !important;
	font-weight: 400;
	box-shadow: none !important;
	outline: none;
}
.aime-optin-notice__details {
	margin: 0 0 12px;
	font-size: 12px;
	color: #646970;
	line-height: 1.55;
}
.aime-optin-notice__details a {
	color: #2271b1;
}
.aime-optin-notice__actions {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: 8px;
}
.aime-optin-notice__btn-allow {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 7px 16px;
	border: 1px solid #2563eb;
	border-radius: 6px;
	background: #2563eb;
	color: #ffffff !important;
	font-size: 12.5px;
	font-weight: 600;
	cursor: pointer;
	line-height: 1.2;
}
.aime-optin-notice__btn-allow:hover,
.aime-optin-notice__btn-allow:focus {
	background: #1d4ed8;
	border-color: #1d4ed8;
}
.aime-optin-notice__btn-skip {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 7px 14px;
	border: 1px solid #cbd5e1;
	border-radius: 6px;
	background: #ffffff;
	color: #334155 !important;
	font-size: 12.5px;
	font-weight: 600;
	cursor: pointer;
	line-height: 1.2;
}
.aime-optin-notice__btn-skip:hover,
.aime-optin-notice__btn-skip:focus {
	background: #f8fafc;
	border-color: #94a3b8;
	color: #0f172a !important;
}
';
		wp_add_inline_style( 'common', $css );

		$nonce    = wp_create_nonce( self::AJAX_ACTION );
		$ajax_url = admin_url( 'admin-ajax.php' );
		$js       = sprintf(
			'(function(){document.addEventListener("click",function(e){var box=document.getElementById("aime-usage-optin-notice");if(!box||!e.target||!e.target.closest){return;}var toggle=e.target.closest(".aime-optin-notice__toggle");if(toggle){e.preventDefault();var details=document.getElementById("aime-optin-details");if(details){var show=details.hidden;details.hidden=!show;toggle.setAttribute("aria-expanded",show?"true":"false");}return;}var btn=e.target.closest("[data-aime-optin-action]");var close=e.target.closest("#aime-usage-optin-notice .notice-dismiss");var act=btn?btn.getAttribute("data-aime-optin-action"):(close?"decline":"");if(!act){return;}var buttons=box.querySelectorAll("button[data-aime-optin-action]");buttons.forEach(function(b){b.disabled=true;});var fd=new FormData();fd.append("action",%s);fd.append("nonce",%s);fd.append("optin_action",act);fetch(%s,{method:"POST",credentials:"same-origin",body:fd}).catch(function(){}).finally(function(){box.remove();});});})();',
			wp_json_encode( self::AJAX_ACTION ),
			wp_json_encode( $nonce ),
			wp_json_encode( $ajax_url )
		);
		wp_add_inline_script( 'common', $js );
	}

	/**
	 * Render the Appsero-style opt-in notice.
	 */
	public static function render(): void {
		if ( ! self::should_display() ) {
			return;
		}
		?>
		<div id="aime-usage-optin-notice" class="notice notice-info aime-optin-notice">
			<p class="aime-optin-notice__title">
				<?php esc_html_e( 'Want to help make AI Marketing Expert even more awesome?', 'ai-marketing-expert' ); ?>
			</p>
			<p class="aime-optin-notice__desc">
				<?php esc_html_e( 'Allow AI Marketing Expert to collect non-sensitive diagnostic data and usage information.', 'ai-marketing-expert' ); ?>
				<a href="#" class="aime-optin-notice__toggle" aria-expanded="false" aria-controls="aime-optin-details"><?php esc_html_e( 'what we collect', 'ai-marketing-expert' ); ?></a>
			</p>
			<p id="aime-optin-details" class="description aime-optin-notice__details" hidden>
				<?php esc_html_e( 'Website URL and site name, WordPress/PHP/plugin version, site language, multisite and WooCommerce status, user count, active AI Marketing Expert modules, active/inactive plugin counts, AI provider connection/fallback counts and provider slugs (never API keys), admin name and admin email address (for critical updates, bug follow-ups, and optional announcements). No IP address, API keys, SMTP passwords, subscribers, chat logs, or customer records are ever collected. You can turn this off anytime in Settings.', 'ai-marketing-expert' ); ?>
				<a href="<?php echo esc_url( self::PRIVACY_URL ); ?>" target="_blank" rel="noopener noreferrer">
					<?php esc_html_e( 'Learn more', 'ai-marketing-expert' ); ?>
				</a>
			</p>
			<div class="aime-optin-notice__actions">
				<button type="button" class="aime-optin-notice__btn-allow" data-aime-optin-action="allow">
					<?php esc_html_e( 'Allow', 'ai-marketing-expert' ); ?>
				</button>
				<button type="button" class="aime-optin-notice__btn-skip" data-aime-optin-action="decline">
					<?php esc_html_e( 'No thanks', 'ai-marketing-expert' ); ?>
				</button>
			</div>
		</div>
		<?php
	}

	/**
	 * Handle explicit Allow / No thanks AJAX click.
	 */
	public static function handle_action(): void {
		check_ajax_referer( self::AJAX_ACTION, 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Unauthorized.', 'ai-marketing-expert' ) ), 403 );
		}

		$action = isset( $_POST['optin_action'] ) ? sanitize_key( wp_unslash( $_POST['optin_action'] ) ) : 'decline';

		if ( 'allow' === $action ) {
			self::set_consent( true );
			wp_send_json_success( array( 'status' => 'allowed' ) );
		}

		// "No thanks" / close (×): zero data sent, silenced for 365 days.
		update_option( self::STATUS_OPTION, 'declined', false );
		update_option( self::DISMISSED_UNTIL_OPTION, time() + ( self::DISMISS_DAYS * DAY_IN_SECONDS ), false );
		wp_send_json_success( array( 'status' => 'declined' ) );
	}

	/**
	 * Periodic background sync (hooked to aime_daily_cleanup).
	 * Sends at most once every 30 days, or when plugin version changes.
	 */
	public static function maybe_sync(): void {
		if ( ! self::is_allowed() ) {
			return;
		}

		$last_send    = (int) get_option( self::LAST_SEND_OPTION, 0 );
		$last_version = (string) get_option( self::LAST_VERSION_OPTION, '' );
		$version_new  = ( AIME_VERSION !== $last_version );
		$due          = ! $last_send || ( time() - $last_send ) >= ( self::SYNC_INTERVAL_DAYS * DAY_IN_SECONDS );

		if ( ! $version_new && ! $due ) {
			return;
		}

		self::send_snapshot( 'active' );
	}

	/**
	 * Collect strictly disclosed non-sensitive site diagnostics (zero IP/keys/logs).
	 *
	 * @param string $status Site status ('active').
	 * @return array<string, mixed>
	 */
	private static function build_payload( string $status = 'active' ): array {
		$admin_users = get_users(
			array(
				'role'    => 'administrator',
				'orderby' => 'ID',
				'order'   => 'ASC',
				'number'  => 1,
				'fields'  => array( 'display_name', 'first_name', 'last_name' ),
			)
		);

		$admin_name = '';
		if ( is_array( $admin_users ) && ! empty( $admin_users[0] ) ) {
			$u          = $admin_users[0];
			$full       = trim( ( $u->first_name ?? '' ) . ' ' . ( $u->last_name ?? '' ) );
			$admin_name = '' !== $full ? $full : (string) ( $u->display_name ?? '' );
		}

		$active_plugins_count   = 0;
		$inactive_plugins_count = 0;
		if ( ! function_exists( 'get_plugins' ) ) {
			require_once ABSPATH . 'wp-admin/includes/plugin.php';
		}
		if ( function_exists( 'get_plugins' ) ) {
			$all_plugins          = get_plugins();
			$active_list          = (array) get_option( 'active_plugins', array() );
			$active_plugins_count = count( $active_list );
			$inactive_plugins_count = max( 0, count( $all_plugins ) - $active_plugins_count );
		}

		$active_modules = array();
		if ( class_exists( '\WPSpace\AiMarketingExpert\Plugin' ) ) {
			$manager = \WPSpace\AiMarketingExpert\Plugin::instance()->modules();
			foreach ( array_keys( $manager->get_all() ) as $module_id ) {
				if ( $manager->is_active( $module_id ) ) {
					$active_modules[] = sanitize_key( $module_id );
				}
			}
		}

		$user_counts = count_users();
		$users_total = isset( $user_counts['total_users'] ) ? absint( $user_counts['total_users'] ) : 0;

		// Non-sensitive AI connection counts & provider slugs only (never API keys).
		$raw_ai_connections = get_option( 'aime_ai_connections', array() );
		$ai_providers_count = 0;
		$ai_enabled_count   = 0;
		$ai_fallback_count  = 0;
		$ai_provider_names  = array();
		if ( is_array( $raw_ai_connections ) ) {
			$ai_providers_count = count( $raw_ai_connections );
			foreach ( $raw_ai_connections as $conn ) {
				if ( ! is_array( $conn ) ) {
					continue;
				}
				$prov = sanitize_key( (string) ( $conn['provider'] ?? '' ) );
				if ( '' !== $prov ) {
					$ai_provider_names[] = $prov;
				}
				$enabled = ! array_key_exists( 'enabled', $conn ) || ! empty( $conn['enabled'] );
				if ( $enabled ) {
					$ai_enabled_count++;
					$primary_for = isset( $conn['primary_for'] ) && is_array( $conn['primary_for'] ) ? $conn['primary_for'] : array();
					if ( empty( $primary_for ) ) {
						$ai_fallback_count++;
					}
				}
			}
		}
		$ai_provider_names = array_values( array_unique( $ai_provider_names ) );

		return array(
			'plugin'                 => 'ai-marketing-expert',
			'plugin_version'         => AIME_VERSION,
			'consent'                => true,
			'status'                 => sanitize_key( $status ),
			'site_url'               => home_url( '/' ),
			'site_name'              => wp_strip_all_tags( get_bloginfo( 'name' ) ),
			'admin_email'            => sanitize_email( (string) get_option( 'admin_email', '' ) ),
			'admin_name'             => sanitize_text_field( $admin_name ),
			'wp_version'             => get_bloginfo( 'version' ),
			'php_version'            => PHP_VERSION,
			'locale'                 => get_locale(),
			'is_multisite'           => is_multisite() ? 1 : 0,
			'is_woocommerce'         => class_exists( 'WooCommerce' ) ? 1 : 0,
			'users_count'            => $users_total,
			'active_modules'         => $active_modules,
			'active_plugins_count'   => $active_plugins_count,
			'inactive_plugins_count' => $inactive_plugins_count,
			'ai_providers_count'     => $ai_providers_count,
			'ai_enabled_count'       => $ai_enabled_count,
			'ai_fallback_count'      => $ai_fallback_count,
			'ai_provider_names'      => $ai_provider_names,
			'consent_at'             => (string) get_option( self::CONSENT_AT_OPTION, gmdate( 'c' ) ),
			'updated_at'             => gmdate( 'c' ),
		);
	}

	/**
	 * Transmit the consented snapshot to the HTTPS endpoint.
	 *
	 * @param string $status Site status.
	 */
	private static function send_snapshot( string $status = 'active' ): void {
		/**
		 * Filter the optional usage opt-in receiver endpoint.
		 * Return an empty string to disable all outbound requests.
		 *
		 * @param string $endpoint HTTPS REST endpoint URL.
		 */
		$endpoint = (string) apply_filters( 'aime_usage_optin_endpoint', self::DEFAULT_ENDPOINT );
		if ( '' === $endpoint || 0 !== strpos( $endpoint, 'https://' ) ) {
			return;
		}

		$payload = self::build_payload( $status );

		$response = wp_remote_post(
			$endpoint,
			array(
				'timeout'     => 3,
				'redirection' => 0,
				'sslverify'   => true,
				'headers'     => array(
					'Content-Type' => 'application/json; charset=utf-8',
				),
				'body'        => wp_json_encode( $payload ),
			)
		);

		if ( ! is_wp_error( $response ) && wp_remote_retrieve_response_code( $response ) >= 200 && wp_remote_retrieve_response_code( $response ) < 300 ) {
			update_option( self::LAST_SEND_OPTION, time(), false );
			update_option( self::LAST_VERSION_OPTION, AIME_VERSION, false );
		}
	}

	/**
	 * Notify the endpoint when a previously opted-in site revokes consent in Settings.
	 */
	private static function send_optout_ping(): void {
		$endpoint = (string) apply_filters( 'aime_usage_optin_endpoint', self::DEFAULT_ENDPOINT );
		if ( '' === $endpoint || 0 !== strpos( $endpoint, 'https://' ) ) {
			return;
		}

		wp_remote_post(
			$endpoint,
			array(
				'timeout'     => 3,
				'redirection' => 0,
				'sslverify'   => true,
				'headers'     => array(
					'Content-Type' => 'application/json; charset=utf-8',
				),
				'body'        => wp_json_encode(
					array(
						'plugin'         => 'ai-marketing-expert',
						'plugin_version' => AIME_VERSION,
						'consent'        => false,
						'status'         => 'opted_out',
						'site_url'       => home_url( '/' ),
						'updated_at'     => gmdate( 'c' ),
					)
				),
			)
		);
	}
}

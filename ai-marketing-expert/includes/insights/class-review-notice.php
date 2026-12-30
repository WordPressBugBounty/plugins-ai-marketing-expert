<?php
/**
 * Polite, WP.org-compliant 7-Day WordPress.org Review Notice.
 *
 * Strict compliance rules:
 * - Scoped ONLY to AI Marketing Expert's own admin screens (zero global nagging).
 * - Never stacks on top of the UsageOptIn notice on the same page load.
 * - Triggers strictly after >= 7 days since first install/upgrade (`aime_installed_at`).
 * - Zero review gating: "Rate on WordPress.org" and "Need Help?" appear side by side.
 * - Supports "Remind me later" (14 days), permanent dismissal ("Already rated" / ×),
 *   and respects white-label branding (`hide_external_links`) and `aime_show_review_notice`.
 *
 * @package WPSpace\AiMarketingExpert\Insights
 */

namespace WPSpace\AiMarketingExpert\Insights;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class ReviewNotice {

	/**
	 * Option storing the first install/upgrade timestamp (Unix seconds).
	 */
	private const INSTALLED_AT_OPTION = 'aime_installed_at';

	/**
	 * User meta key: 1 when permanently dismissed (closed, already rated, or clicked rate).
	 */
	private const DISMISSED_META_KEY = 'aime_review_notice_dismissed';

	/**
	 * User meta key: Unix timestamp until which the notice is snoozed.
	 */
	private const REMIND_AFTER_META_KEY = 'aime_review_remind_after';

	/**
	 * Snooze duration in days when the user clicks "Remind me later".
	 */
	private const REMIND_DAYS = 14;

	/**
	 * Minimum days active before showing the review prompt (strictly 7 days).
	 */
	private const MIN_DAYS_ACTIVE = 7;

	/**
	 * AJAX action & nonce name.
	 */
	private const AJAX_ACTION = 'aime_review_notice_action';

	/**
	 * WordPress.org review & support URLs.
	 */
	private const REVIEW_URL  = 'https://wordpress.org/support/plugin/ai-marketing-expert/reviews/#new-post';
	private const SUPPORT_URL = 'https://wordpress.org/support/plugin/ai-marketing-expert/';

	/**
	 * Register hooks.
	 */
	public static function init(): void {
		add_action( 'admin_init', array( __CLASS__, 'maybe_set_installed_at' ) );
		add_action( 'admin_notices', array( __CLASS__, 'render' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'wp_ajax_' . self::AJAX_ACTION, array( __CLASS__, 'handle_action' ) );
	}

	/**
	 * Ensure an install/upgrade timestamp exists for sites upgraded in place.
	 */
	public static function maybe_set_installed_at(): void {
		if ( ! get_option( self::INSTALLED_AT_OPTION ) ) {
			add_option( self::INSTALLED_AT_OPTION, time(), '', false );
		}
	}

	/**
	 * Check whether the current admin screen belongs to AI Marketing Expert.
	 */
	private static function is_plugin_screen(): bool {
		if ( ! function_exists( 'get_current_screen' ) ) {
			return false;
		}
		$screen = get_current_screen();
		if ( ! $screen || empty( $screen->id ) ) {
			return false;
		}
		return false !== strpos( $screen->id, 'ai-marketing-expert' );
	}

	/**
	 * Strictly check whether the plugin has been active for at least 7 days.
	 */
	private static function has_used_seven_days(): bool {
		$installed_at = (int) get_option( self::INSTALLED_AT_OPTION, 0 );
		if ( $installed_at <= 0 ) {
			return false;
		}
		return ( time() - $installed_at ) >= ( self::MIN_DAYS_ACTIVE * DAY_IN_SECONDS );
	}

	/**
	 * Determine whether the review notice should render right now.
	 */
	private static function should_display(): bool {
		if ( ! current_user_can( 'manage_options' ) ) {
			return false;
		}

		if ( ! self::is_plugin_screen() ) {
			return false;
		}

		// Never stack on top of the opt-in notice on the same screen load.
		if ( class_exists( __NAMESPACE__ . '\UsageOptIn' ) && UsageOptIn::should_display() ) {
			return false;
		}

		/**
		 * Allow add-ons or site owners to hide the WordPress.org review prompt.
		 *
		 * @param bool $show Whether to display the review notice.
		 */
		if ( ! apply_filters( 'aime_show_review_notice', true ) ) {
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

		$user_id = get_current_user_id();
		if ( ! $user_id ) {
			return false;
		}

		if ( '1' === (string) get_user_meta( $user_id, self::DISMISSED_META_KEY, true ) ) {
			return false;
		}

		$remind_after = (int) get_user_meta( $user_id, self::REMIND_AFTER_META_KEY, true );
		if ( $remind_after > time() ) {
			return false;
		}

		return self::has_used_seven_days();
	}

	/**
	 * Attach scoped styles and dismiss/snooze script via core WordPress handles.
	 */
	public static function enqueue_assets(): void {
		if ( ! self::should_display() ) {
			return;
		}

		$css = '
.aime-review-notice {
	background: #ffffff !important;
	border: 1px solid #e2e8f0 !important;
	border-left: 4px solid #10b981 !important;
	border-radius: 8px;
	padding: 13px 40px 13px 18px !important;
	box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}
.aime-review-notice__inner {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	justify-content: space-between;
	gap: 10px 20px;
}
.aime-review-notice__copy {
	flex: 1 1 380px;
	min-width: 0;
}
.aime-review-notice__title {
	margin: 0 0 3px;
	font-size: 13.5px;
	font-weight: 700;
	color: #0f172a;
	line-height: 1.35;
}
.aime-review-notice__desc {
	margin: 0;
	font-size: 12.5px;
	color: #475569;
	line-height: 1.5;
}
.aime-review-notice__actions {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: 8px 12px;
	flex-shrink: 0;
}
.aime-review-notice__btn-primary {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 7px 14px;
	border-radius: 6px;
	background: #059669;
	color: #ffffff !important;
	font-size: 12.5px;
	font-weight: 600;
	text-decoration: none !important;
	line-height: 1.2;
}
.aime-review-notice__btn-primary:hover,
.aime-review-notice__btn-primary:focus {
	background: #047857;
	color: #ffffff !important;
}
.aime-review-notice__link {
	background: transparent;
	border: 0;
	padding: 4px 2px;
	color: #475569 !important;
	font-size: 12.5px;
	font-weight: 500;
	text-decoration: underline;
	cursor: pointer;
	line-height: 1.3;
}
.aime-review-notice__link:hover,
.aime-review-notice__link:focus {
	color: #0f172a !important;
}
';
		wp_add_inline_style( 'common', $css );

		$nonce    = wp_create_nonce( self::AJAX_ACTION );
		$ajax_url = admin_url( 'admin-ajax.php' );
		$js       = sprintf(
			'(function(){document.addEventListener("click",function(e){var box=document.getElementById("aime-review-notice");if(!box||!e.target||!e.target.closest){return;}var btn=e.target.closest("[data-aime-review-action]");var close=e.target.closest("#aime-review-notice .notice-dismiss");var act=btn?btn.getAttribute("data-aime-review-action"):(close?"dismiss":"");if(!act){return;}var fd=new FormData();fd.append("action",%s);fd.append("nonce",%s);fd.append("review_action",act);fetch(%s,{method:"POST",credentials:"same-origin",body:fd}).catch(function(){});box.remove();});})();',
			wp_json_encode( self::AJAX_ACTION ),
			wp_json_encode( $nonce ),
			wp_json_encode( $ajax_url )
		);
		wp_add_inline_script( 'common', $js );
	}

	/**
	 * Render the 7-day review notice inside AI Marketing Expert admin screens.
	 */
	public static function render(): void {
		if ( ! self::should_display() ) {
			return;
		}
		?>
		<div id="aime-review-notice" class="notice notice-success is-dismissible aime-review-notice">
			<div class="aime-review-notice__inner">
				<div class="aime-review-notice__copy">
					<p class="aime-review-notice__title">
						<?php esc_html_e( 'You have been using AI Marketing Expert for a week — how is it going?', 'ai-marketing-expert' ); ?>
					</p>
					<p class="aime-review-notice__desc">
						<?php esc_html_e( 'A quick 5-star review on WordPress.org helps keep the free core plugin improving. Running into an issue instead? Reach out on support and we will fix it fast.', 'ai-marketing-expert' ); ?>
					</p>
				</div>
				<div class="aime-review-notice__actions">
					<a
						href="<?php echo esc_url( self::REVIEW_URL ); ?>"
						target="_blank"
						rel="noopener noreferrer"
						class="aime-review-notice__btn-primary"
						data-aime-review-action="rated"
					>
						<?php esc_html_e( 'Rate on WordPress.org →', 'ai-marketing-expert' ); ?>
					</a>
					<a
						href="<?php echo esc_url( self::SUPPORT_URL ); ?>"
						target="_blank"
						rel="noopener noreferrer"
						class="aime-review-notice__link"
					>
						<?php esc_html_e( 'Need Help?', 'ai-marketing-expert' ); ?>
					</a>
					<button type="button" class="aime-review-notice__link" data-aime-review-action="later">
						<?php esc_html_e( 'Remind me later', 'ai-marketing-expert' ); ?>
					</button>
					<button type="button" class="aime-review-notice__link" data-aime-review-action="dismiss">
						<?php esc_html_e( 'Already rated', 'ai-marketing-expert' ); ?>
					</button>
				</div>
			</div>
		</div>
		<?php
	}

	/**
	 * Persist dismiss / snooze / rated actions for the current administrator.
	 */
	public static function handle_action(): void {
		check_ajax_referer( self::AJAX_ACTION, 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Unauthorized.', 'ai-marketing-expert' ) ), 403 );
		}

		$action  = isset( $_POST['review_action'] ) ? sanitize_key( wp_unslash( $_POST['review_action'] ) ) : 'dismiss';
		$user_id = get_current_user_id();

		if ( 'later' === $action ) {
			$remind_after = time() + ( self::REMIND_DAYS * DAY_IN_SECONDS );
			update_user_meta( $user_id, self::REMIND_AFTER_META_KEY, $remind_after );
			wp_send_json_success( array( 'remind_after' => $remind_after ) );
		}

		if ( in_array( $action, array( 'dismiss', 'rated' ), true ) ) {
			update_user_meta( $user_id, self::DISMISSED_META_KEY, '1' );
			delete_user_meta( $user_id, self::REMIND_AFTER_META_KEY );
			wp_send_json_success( array( 'dismissed' => true ) );
		}

		wp_send_json_error( array( 'message' => __( 'Invalid action.', 'ai-marketing-expert' ) ), 400 );
	}
}

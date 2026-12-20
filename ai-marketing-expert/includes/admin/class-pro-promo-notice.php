<?php
/**
 * Compact, WP.org-compliant Pro Add-on Admin Notice.
 *
 * - Clean white background with multi-color feature pills and 2 CTAs
 *   ("Quick Upgrade — $39" and "View All Plans").
 * - Clicking the native WordPress close button (×) hides the notice for 25 days
 *   via per-user meta and an authenticated AJAX nonce request.
 * - Automatically hidden whenever an add-on filters `aime_show_admin_promo_notice` to false.
 *
 * @package WPSpace\AiMarketingExpert
 */

namespace WPSpace\AiMarketingExpert;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class ProPromoNotice {

	/**
	 * User meta key storing the Unix timestamp until which the notice stays dismissed.
	 */
	private const DISMISS_META_KEY = 'aime_pro_notice_dismissed_until';

	/**
	 * Number of days to hide the notice after the user clicks the close (×) button.
	 */
	private const DISMISS_DAYS = 25;

	/**
	 * AJAX action & nonce name.
	 */
	private const AJAX_ACTION = 'aime_dismiss_pro_notice';

	/**
	 * Register hooks.
	 */
	public static function init(): void {
		add_action( 'admin_notices', array( __CLASS__, 'render' ) );
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'wp_ajax_' . self::AJAX_ACTION, array( __CLASS__, 'handle_dismiss' ) );
	}

	/**
	 * Determine whether the current administrator should see the notice.
	 */
	private static function should_display(): bool {
		if ( ! current_user_can( 'manage_options' ) ) {
			return false;
		}

		/**
		 * Allow add-ons (such as AI Marketing Expert Pro) or site owners to hide this notice.
		 *
		 * @param bool $show Whether to display the notice.
		 */
		if ( ! apply_filters( 'aime_show_admin_promo_notice', true ) ) {
			return false;
		}

		$user_id = get_current_user_id();
		if ( ! $user_id ) {
			return false;
		}

		$dismissed_until = (int) get_user_meta( $user_id, self::DISMISS_META_KEY, true );
		if ( $dismissed_until > time() ) {
			return false;
		}

		return true;
	}

	/**
	 * Attach scoped CSS and dismiss handler using core WP handles (no raw inline tags).
	 */
	public static function enqueue_assets(): void {
		if ( ! self::should_display() ) {
			return;
		}

		$css = '
.aime-pro-admin-notice {
	background: #ffffff !important;
	border: 1px solid #e2e8f0 !important;
	border-left: 4px solid #4f46e5 !important;
	border-radius: 8px;
	padding: 14px 40px 14px 18px !important;
	box-shadow: 0 1px 3px rgba(15, 23, 42, 0.05);
}
.aime-pro-admin-notice__inner {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	justify-content: space-between;
	gap: 12px 20px;
}
.aime-pro-admin-notice__copy {
	flex: 1 1 420px;
	min-width: 0;
}
.aime-pro-admin-notice__top {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: 8px;
	margin: 0 0 5px;
}
.aime-pro-admin-notice__eyebrow {
	display: inline-block;
	padding: 2px 8px;
	border-radius: 999px;
	background: #eef2ff;
	color: #4338ca;
	font-size: 11px;
	font-weight: 700;
	letter-spacing: 0.03em;
	text-transform: uppercase;
	line-height: 1.5;
}
.aime-pro-admin-notice__title {
	margin: 0;
	font-size: 14px;
	font-weight: 700;
	color: #0f172a;
	line-height: 1.35;
}
.aime-pro-admin-notice__desc {
	margin: 0 0 9px;
	font-size: 12.5px;
	color: #475569;
	line-height: 1.5;
}
.aime-pro-admin-notice__pills {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: 6px;
}
.aime-pro-admin-notice__pill {
	display: inline-flex;
	align-items: center;
	padding: 2px 9px;
	border-radius: 999px;
	font-size: 11px;
	font-weight: 600;
	line-height: 1.5;
	white-space: nowrap;
}
.aime-pro-admin-notice__pill--chat { background: #f3e8ff; color: #7e22ce; }
.aime-pro-admin-notice__pill--analytics { background: #dbeafe; color: #1d4ed8; }
.aime-pro-admin-notice__pill--email { background: #d1fae5; color: #047857; }
.aime-pro-admin-notice__pill--workflow { background: #fef3c7; color: #b45309; }
.aime-pro-admin-notice__pill--woo { background: #ffe4e6; color: #be123c; }
.aime-pro-admin-notice__pill--wl { background: #e0e7ff; color: #3730a3; }
.aime-pro-admin-notice__actions {
	display: flex;
	flex-flow: row wrap;
	align-items: center;
	gap: 8px;
	flex-shrink: 0;
}
.aime-pro-admin-notice__btn-primary {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 8px 15px;
	border-radius: 6px;
	background: #4f46e5;
	color: #ffffff !important;
	font-size: 12.5px;
	font-weight: 600;
	text-decoration: none !important;
	line-height: 1.2;
	box-shadow: 0 1px 2px rgba(79, 70, 229, 0.25);
	transition: background 0.15s ease;
}
.aime-pro-admin-notice__btn-primary:hover,
.aime-pro-admin-notice__btn-primary:focus {
	background: #4338ca;
	color: #ffffff !important;
}
.aime-pro-admin-notice__btn-secondary {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	padding: 7px 13px;
	border-radius: 6px;
	background: #ffffff;
	border: 1px solid #cbd5e1;
	color: #334155 !important;
	font-size: 12.5px;
	font-weight: 600;
	text-decoration: none !important;
	line-height: 1.2;
	transition: background 0.15s ease, border-color 0.15s ease;
}
.aime-pro-admin-notice__btn-secondary:hover,
.aime-pro-admin-notice__btn-secondary:focus {
	background: #f8fafc;
	border-color: #94a3b8;
	color: #0f172a !important;
}
';
		wp_add_inline_style( 'common', $css );

		$nonce    = wp_create_nonce( self::AJAX_ACTION );
		$ajax_url = admin_url( 'admin-ajax.php' );
		$js       = sprintf(
			'(function(){document.addEventListener("click",function(e){var btn=e.target&&e.target.closest?e.target.closest("#aime-pro-admin-notice .notice-dismiss"):null;if(!btn){return;}var fd=new FormData();fd.append("action",%s);fd.append("nonce",%s);fetch(%s,{method:"POST",credentials:"same-origin",body:fd}).catch(function(){});});})();',
			wp_json_encode( self::AJAX_ACTION ),
			wp_json_encode( $nonce ),
			wp_json_encode( $ajax_url )
		);
		wp_add_inline_script( 'common', $js );
	}

	/**
	 * Render the compact white-background Pro notice.
	 */
	public static function render(): void {
		if ( ! self::should_display() ) {
			return;
		}

		$quick_upgrade_url = 'https://wpthemespace.com/checkout/?add-to-cart=18139&variation_id=18144&utm_source=wp_plugin&utm_medium=admin_notice&utm_campaign=quick_upgrade_39';
		$all_plans_url     = 'https://wpthemespace.com/ai-marketing-expert/?utm_source=wp_plugin&utm_medium=admin_notice&utm_campaign=view_all_plans#pricing';
		?>
		<div id="aime-pro-admin-notice" class="notice notice-info is-dismissible aime-pro-admin-notice">
			<div class="aime-pro-admin-notice__inner">
				<div class="aime-pro-admin-notice__copy">
					<div class="aime-pro-admin-notice__top">
						<span class="aime-pro-admin-notice__eyebrow"><?php esc_html_e( 'AI Marketing Expert Pro', 'ai-marketing-expert' ); ?></span>
						<p class="aime-pro-admin-notice__title">
							<?php esc_html_e( 'Turn WordPress Visitors Into Paying Customers on Autopilot', 'ai-marketing-expert' ); ?>
						</p>
					</div>
					<p class="aime-pro-admin-notice__desc">
						<?php esc_html_e( 'Unlock Visual Workflow Automation, WooCommerce 1-Click Product Cards in Chat, Bulk AI Product Copywriting, Live Traffic Pulse, and Agency White-Label — with zero monthly SaaS fees.', 'ai-marketing-expert' ); ?>
					</p>
					<div class="aime-pro-admin-notice__pills">
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--chat"><?php esc_html_e( 'AI Chatbot + Woo Cards', 'ai-marketing-expert' ); ?></span>
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--analytics"><?php esc_html_e( 'AI Live Analytics', 'ai-marketing-expert' ); ?></span>
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--email"><?php esc_html_e( 'AI Email Automations', 'ai-marketing-expert' ); ?></span>
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--workflow"><?php esc_html_e( 'Visual Workflows', 'ai-marketing-expert' ); ?></span>
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--woo"><?php esc_html_e( 'Bulk Product AI', 'ai-marketing-expert' ); ?></span>
						<span class="aime-pro-admin-notice__pill aime-pro-admin-notice__pill--wl"><?php esc_html_e( 'Agency White-Label', 'ai-marketing-expert' ); ?></span>
					</div>
				</div>
				<div class="aime-pro-admin-notice__actions">
					<a href="<?php echo esc_url( $quick_upgrade_url ); ?>" target="_blank" rel="noopener noreferrer" class="aime-pro-admin-notice__btn-primary">
						<?php esc_html_e( 'Quick Upgrade — $39 →', 'ai-marketing-expert' ); ?>
					</a>
					<a href="<?php echo esc_url( $all_plans_url ); ?>" target="_blank" rel="noopener noreferrer" class="aime-pro-admin-notice__btn-secondary">
						<?php esc_html_e( 'View All Plans', 'ai-marketing-expert' ); ?>
					</a>
				</div>
			</div>
		</div>
		<?php
	}

	/**
	 * Persist dismissal for 25 days when the administrator clicks the close (×) button.
	 */
	public static function handle_dismiss(): void {
		check_ajax_referer( self::AJAX_ACTION, 'nonce' );

		if ( ! current_user_can( 'manage_options' ) ) {
			wp_send_json_error( array( 'message' => __( 'Unauthorized.', 'ai-marketing-expert' ) ), 403 );
		}

		$until = time() + ( self::DISMISS_DAYS * DAY_IN_SECONDS );
		update_user_meta( get_current_user_id(), self::DISMISS_META_KEY, $until );

		wp_send_json_success( array( 'dismissed_until' => $until ) );
	}
}

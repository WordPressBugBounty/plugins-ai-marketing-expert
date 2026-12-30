<?php
/**
 * Compact Elementor-Style Opt-In Deactivation Feedback Modal (WP.org-Compliant).
 *
 * Strict compliance rules:
 * - Loads ONLY on plugins.php and hooks ONLY this plugin's own row via data-plugin.
 * - ZERO silent telemetry or requests on open, close, Escape, or "Skip & Deactivate".
 * - Inline "Other" input stays hidden unless "Other" is selected.
 * - Site URL, admin email, WordPress & PHP versions are sent ONLY if the user
 *   explicitly checks the unchecked-by-default optional checkbox.
 * - Never blocks or traps deactivation (3.5s client / 3s server timeout).
 *
 * @package WPSpace\AiMarketingExpert\Insights
 */

namespace WPSpace\AiMarketingExpert\Insights;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class DeactivationFeedback {

	/**
	 * AJAX action & nonce name.
	 */
	private const AJAX_ACTION = 'aime_deactivation_feedback';

	/**
	 * Default HTTPS receiver endpoint on wpthemespace.com.
	 */
	private const DEFAULT_ENDPOINT = 'https://wpthemespace.com/wp-json/wpts-insights/v1/deactivation';

	/**
	 * Register hooks.
	 */
	public static function init(): void {
		add_action( 'admin_enqueue_scripts', array( __CLASS__, 'enqueue_assets' ) );
		add_action( 'admin_footer-plugins.php', array( __CLASS__, 'render_modal' ) );
		add_action( 'wp_ajax_' . self::AJAX_ACTION, array( __CLASS__, 'handle_submit' ) );
	}

	/**
	 * Determine whether the optional deactivation feedback dialog is enabled.
	 */
	private static function is_enabled(): bool {
		if ( ! current_user_can( 'activate_plugins' ) ) {
			return false;
		}

		/**
		 * Allow add-ons or site owners to disable the deactivation feedback dialog.
		 *
		 * @param bool $enabled Default true.
		 */
		if ( ! apply_filters( 'aime_enable_deactivation_feedback', true ) ) {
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

		return true;
	}

	/**
	 * Allowlisted reason codes and labels (matches aime-output hub 1:1).
	 *
	 * @return array<string, string>
	 */
	private static function get_reasons(): array {
		return array(
			'api_key_friction' => __( "I didn't want to set up or pay for an AI API key", 'ai-marketing-expert' ),
			'too_complex'      => __( 'Too complex — I only needed one feature', 'ai-marketing-expert' ),
			'found_better'     => __( 'I found a better plugin', 'ai-marketing-expert' ),
			'technical_issue'  => __( "I couldn't get the plugin to work", 'ai-marketing-expert' ),
			'missing_feature'  => __( 'Missing a feature I needed', 'ai-marketing-expert' ),
			'temporary'        => __( "It's a temporary deactivation", 'ai-marketing-expert' ),
			'other'            => __( 'Other', 'ai-marketing-expert' ),
		);
	}

	/**
	 * Enqueue modal styles & JS strictly on plugins.php via core handles.
	 *
	 * @param string $hook_suffix Current admin page hook suffix.
	 */
	public static function enqueue_assets( string $hook_suffix ): void {
		if ( 'plugins.php' !== $hook_suffix || ! self::is_enabled() ) {
			return;
		}

		$css = '
.aime-df-overlay {
	position: fixed;
	inset: 0;
	z-index: 100050;
	background: rgba(15, 23, 42, 0.55);
	display: none;
	align-items: center;
	justify-content: center;
	padding: 16px;
}
.aime-df-overlay.is-open {
	display: flex;
}
.aime-df-dialog {
	width: 100%;
	max-width: 560px;
	background: #ffffff;
	border-radius: 6px;
	box-shadow: 0 18px 48px rgba(15, 23, 42, 0.24);
	overflow: hidden;
	font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Oxygen-Sans, Ubuntu, Cantarell, "Helvetica Neue", sans-serif;
	color: #334155;
}
.aime-df-header {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 10px;
	padding: 15px 24px;
	box-shadow: 0 1px 6px rgba(15, 23, 42, 0.08);
	background: #ffffff;
}
.aime-df-header-left {
	display: flex;
	align-items: center;
	gap: 9px;
}
.aime-df-brand-dot {
	width: 22px;
	height: 22px;
	border-radius: 50%;
	background: #4f46e5;
	color: #ffffff;
	display: inline-flex;
	align-items: center;
	justify-content: center;
	font-size: 13px;
}
.aime-df-brand-dot .dashicons {
	font-size: 13px;
	width: 13px;
	height: 13px;
	line-height: 13px;
}
.aime-df-eyebrow {
	margin: 0;
	font-size: 13px;
	font-weight: 700;
	letter-spacing: 0.04em;
	text-transform: uppercase;
	color: #334155;
}
.aime-df-close {
	background: transparent;
	border: 0;
	font-size: 20px;
	line-height: 1;
	color: #94a3b8;
	cursor: pointer;
	padding: 2px 6px;
}
.aime-df-close:hover,
.aime-df-close:focus {
	color: #0f172a;
}
.aime-df-body {
	padding: 24px 28px 18px;
}
.aime-df-heading {
	margin: 0 0 18px;
	font-size: 15.5px;
	font-weight: 700;
	line-height: 1.4;
	color: #334155;
}
.aime-df-reasons {
	margin: 0;
	padding: 0;
	list-style: none;
	display: flex;
	flex-direction: column;
	gap: 11px;
}
.aime-df-reason {
	display: flex;
	align-items: center;
	gap: 14px;
	min-height: 24px;
}
.aime-df-reason label {
	display: inline-flex;
	align-items: center;
	gap: 11px;
	font-size: 13.5px;
	color: #475569;
	line-height: 1.35;
	cursor: pointer;
	flex-shrink: 0;
}
.aime-df-reason input[type="radio"] {
	margin: 0;
	width: 16px;
	height: 16px;
	accent-color: #4f46e5;
	flex-shrink: 0;
}
.aime-df-other-input {
	flex: 1 1 auto;
	min-width: 0;
	height: 38px !important;
	padding: 0 12px !important;
	border: 1px solid #cbd5e1 !important;
	border-radius: 4px !important;
	font-size: 13px !important;
	color: #0f172a !important;
	box-shadow: none !important;
}
.aime-df-other-input:focus {
	border-color: #4f46e5 !important;
	box-shadow: 0 0 0 2px rgba(79, 70, 229, 0.14) !important;
	outline: none !important;
}
.aime-df-optin {
	display: flex;
	align-items: center;
	gap: 7px;
	margin: 16px 0 0;
	font-size: 11.5px;
	color: #64748b;
	line-height: 1.4;
	cursor: pointer;
}
.aime-df-optin input[type="checkbox"] {
	margin: 0;
	width: 13px;
	height: 13px;
	accent-color: #4f46e5;
	flex-shrink: 0;
}
.aime-df-footer {
	display: flex;
	align-items: center;
	justify-content: space-between;
	gap: 12px;
	padding: 16px 28px 22px;
	background: #ffffff;
}
.aime-df-submit {
	display: inline-flex;
	align-items: center;
	justify-content: center;
	height: 36px;
	padding: 0 18px;
	border: 0;
	border-radius: 4px;
	background: #4f46e5;
	color: #ffffff;
	font-size: 13px;
	font-weight: 600;
	cursor: pointer;
	transition: background 0.15s ease, opacity 0.15s ease;
}
.aime-df-submit:hover,
.aime-df-submit:focus {
	background: #4338ca;
}
.aime-df-submit:disabled {
	background: #c7d2fe;
	color: #3730a3;
	cursor: not-allowed;
}
.aime-df-skip {
	background: transparent;
	border: 0;
	color: #64748b;
	font-size: 13px;
	font-weight: 600;
	padding: 6px 4px;
	cursor: pointer;
}
.aime-df-skip:hover,
.aime-df-skip:focus {
	color: #0f172a;
}
@media (max-width: 520px) {
	.aime-df-reason {
		flex-wrap: wrap;
		gap: 8px;
	}
	.aime-df-other-input {
		width: 100%;
	}
}
';
		wp_add_inline_style( 'common', $css );

		$config = array(
			'ajaxUrl'  => admin_url( 'admin-ajax.php' ),
			'action'   => self::AJAX_ACTION,
			'nonce'    => wp_create_nonce( self::AJAX_ACTION ),
			'basename' => AIME_PLUGIN_BASENAME,
			'sending'  => __( 'Sending…', 'ai-marketing-expert' ),
			'submit'   => __( 'Submit & Deactivate', 'ai-marketing-expert' ),
		);

		$js = sprintf(
			'(function(){
var cfg=%s;
var overlay=null,form=null,submitBtn=null,otherInput=null,deactivateUrl="",lastFocus=null;
function ready(fn){if(document.readyState!=="loading"){fn();}else{document.addEventListener("DOMContentLoaded",fn);}}
function closeModal(){if(!overlay){return;}overlay.classList.remove("is-open");overlay.setAttribute("aria-hidden","true");if(lastFocus&&lastFocus.focus){lastFocus.focus();}}
function syncUI(){
if(!form||!submitBtn){return;}
var selected=form.querySelector("input[name=reason]:checked");
var isOther=Boolean(selected&&selected.value==="other");
if(otherInput){
otherInput.hidden=!isOther;
if(!isOther){otherInput.value="";}
}
submitBtn.disabled=!selected;
}
function openModal(url,trigger){
deactivateUrl=url;
lastFocus=trigger;
overlay.classList.add("is-open");
overlay.setAttribute("aria-hidden","false");
syncUI();
var close=overlay.querySelector(".aime-df-close");
if(close){close.focus();}
}
ready(function(){
overlay=document.getElementById("aime-deactivation-feedback-modal");
if(!overlay){return;}
form=document.getElementById("aime-df-form");
submitBtn=document.getElementById("aime-df-submit");
otherInput=document.getElementById("aime-df-other-input");
document.addEventListener("click",function(e){
var link=e.target&&e.target.closest?e.target.closest(".deactivate a"):null;
if(!link){return;}
var row=link.closest("tr[data-plugin]");
if(!row||row.getAttribute("data-plugin")!==cfg.basename){return;}
e.preventDefault();
openModal(link.getAttribute("href")||"",link);
});
overlay.addEventListener("click",function(e){
if(e.target===overlay||e.target.closest(".aime-df-close")){closeModal();return;}
var skip=e.target.closest("#aime-df-skip");
if(skip&&deactivateUrl){window.location.href=deactivateUrl;}
});
document.addEventListener("keydown",function(e){
if(e.key==="Escape"&&overlay.classList.contains("is-open")){closeModal();}
});
form.addEventListener("change",function(e){
syncUI();
if(e.target&&e.target.name==="reason"&&e.target.value==="other"&&otherInput){otherInput.focus();}
});
form.addEventListener("submit",function(e){
e.preventDefault();
if(!deactivateUrl){return;}
var selected=form.querySelector("input[name=reason]:checked");
if(!selected){window.location.href=deactivateUrl;return;}
submitBtn.disabled=true;
submitBtn.textContent=cfg.sending;
var fd=new FormData();
fd.append("action",cfg.action);
fd.append("nonce",cfg.nonce);
fd.append("reasons[]",selected.value);
fd.append("comment",selected.value==="other"&&otherInput?otherInput.value.trim():"");
var diag=form.querySelector("#aime-df-include-diag");
fd.append("include_diagnostics",diag&&diag.checked?"1":"0");
var ctrl=typeof AbortController!=="undefined"?new AbortController():null;
var timer=ctrl?setTimeout(function(){ctrl.abort();},3500):null;
fetch(cfg.ajaxUrl,{method:"POST",credentials:"same-origin",body:fd,signal:ctrl?ctrl.signal:undefined})
.catch(function(){})
.finally(function(){if(timer){clearTimeout(timer);}window.location.href=deactivateUrl;});
});
});
})();',
			wp_json_encode( $config )
		);

		wp_add_inline_script( 'common', $js );
	}

	/**
	 * Render the compact Elementor-style modal in plugins.php footer.
	 */
	public static function render_modal(): void {
		if ( ! self::is_enabled() ) {
			return;
		}
		$reasons = self::get_reasons();
		?>
		<div id="aime-deactivation-feedback-modal" class="aime-df-overlay" aria-hidden="true">
			<div class="aime-df-dialog" role="dialog" aria-modal="true" aria-labelledby="aime-df-title">
				<div class="aime-df-header">
					<div class="aime-df-header-left">
						<span class="aime-df-brand-dot" aria-hidden="true"><span class="dashicons dashicons-megaphone"></span></span>
						<span class="aime-df-eyebrow"><?php esc_html_e( 'Quick Feedback', 'ai-marketing-expert' ); ?></span>
					</div>
					<button type="button" class="aime-df-close" aria-label="<?php esc_attr_e( 'Close dialog', 'ai-marketing-expert' ); ?>">&times;</button>
				</div>
				<form id="aime-df-form">
					<div class="aime-df-body">
						<h2 id="aime-df-title" class="aime-df-heading">
							<?php esc_html_e( 'If you have a moment, please share why you are deactivating AI Marketing Expert:', 'ai-marketing-expert' ); ?>
						</h2>
						<ul class="aime-df-reasons">
							<?php foreach ( $reasons as $key => $label ) : ?>
								<li class="aime-df-reason">
									<label>
										<input type="radio" name="reason" value="<?php echo esc_attr( $key ); ?>" />
										<span><?php echo esc_html( $label ); ?></span>
									</label>
									<?php if ( 'other' === $key ) : ?>
										<input
											id="aime-df-other-input"
											type="text"
											maxlength="500"
											class="aime-df-other-input"
											placeholder="<?php esc_attr_e( 'Please share the reason', 'ai-marketing-expert' ); ?>"
											hidden
										/>
									<?php endif; ?>
								</li>
							<?php endforeach; ?>
						</ul>
						<label class="aime-df-optin">
							<input id="aime-df-include-diag" type="checkbox" value="1" />
							<span><?php esc_html_e( 'Include site URL, admin email, WP & PHP versions (optional). Skip sends zero data.', 'ai-marketing-expert' ); ?></span>
						</label>
					</div>
					<div class="aime-df-footer">
						<button type="submit" id="aime-df-submit" class="aime-df-submit" disabled>
							<?php esc_html_e( 'Submit & Deactivate', 'ai-marketing-expert' ); ?>
						</button>
						<button type="button" id="aime-df-skip" class="aime-df-skip">
							<?php esc_html_e( 'Skip & Deactivate', 'ai-marketing-expert' ); ?>
						</button>
					</div>
				</form>
			</div>
		</div>
		<?php
	}

	/**
	 * Handle explicit opt-in feedback submission (never runs on skip or close).
	 */
	public static function handle_submit(): void {
		check_ajax_referer( self::AJAX_ACTION, 'nonce' );

		if ( ! current_user_can( 'activate_plugins' ) ) {
			wp_send_json_error( array( 'message' => __( 'Unauthorized.', 'ai-marketing-expert' ) ), 403 );
		}

		$allowed_reasons = array_keys( self::get_reasons() );
		$raw_reasons     = isset( $_POST['reasons'] ) && is_array( $_POST['reasons'] )
			? array_map( 'sanitize_key', wp_unslash( $_POST['reasons'] ) )
			: array();
		$reasons         = array_values( array_unique( array_intersect( $raw_reasons, $allowed_reasons ) ) );

		$raw_comment = isset( $_POST['comment'] ) ? sanitize_text_field( wp_unslash( $_POST['comment'] ) ) : '';
		$comment     = function_exists( 'mb_substr' ) ? mb_substr( $raw_comment, 0, 500, 'UTF-8' ) : substr( $raw_comment, 0, 500 );

		if ( empty( $reasons ) && '' === trim( $comment ) ) {
			wp_send_json_error( array( 'message' => __( 'Please select a reason.', 'ai-marketing-expert' ) ), 400 );
		}

		$include_diagnostics = isset( $_POST['include_diagnostics'] ) && '1' === sanitize_text_field( wp_unslash( $_POST['include_diagnostics'] ) );

		$payload = array(
			'plugin'         => 'ai-marketing-expert',
			'plugin_version' => AIME_VERSION,
			'reasons'        => $reasons,
			'comment'        => $comment,
			'timestamp'      => gmdate( 'c' ),
		);

		// Sent ONLY when the user explicitly ticks the unchecked-by-default checkbox.
		if ( $include_diagnostics ) {
			$payload['site_url']    = home_url( '/' );
			$payload['admin_email'] = sanitize_email( (string) get_option( 'admin_email', '' ) );
			$payload['wp_version']  = get_bloginfo( 'version' );
			$payload['php_version'] = PHP_VERSION;
		}

		update_option( 'aime_last_deactivation_feedback', $payload, false );

		/**
		 * Filter the optional deactivation feedback receiver endpoint.
		 * Return an empty string to keep feedback strictly local without any remote POST.
		 *
		 * @param string $endpoint HTTPS REST endpoint URL.
		 */
		$endpoint = (string) apply_filters( 'aime_deactivation_feedback_endpoint', self::DEFAULT_ENDPOINT );

		if ( '' !== $endpoint && 0 === strpos( $endpoint, 'https://' ) ) {
			wp_remote_post(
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
		}

		wp_send_json_success( array( 'submitted' => true ) );
	}
}

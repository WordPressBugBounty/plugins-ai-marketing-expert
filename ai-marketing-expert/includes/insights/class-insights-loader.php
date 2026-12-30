<?php
/**
 * Insights Loader — single entry point for all WP.org-compliant opt-in notices
 * and feedback flows.
 *
 * Keeps telemetry opt-in, 7-day review prompt, and deactivation feedback neatly
 * isolated from core plugin modules so each can be audited or disabled easily.
 *
 * @package WPSpace\AiMarketingExpert\Insights
 */

namespace WPSpace\AiMarketingExpert\Insights;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class InsightsLoader {

	/**
	 * Whether insights hooks have already been initialized.
	 *
	 * @var bool
	 */
	private static bool $initialized = false;

	/**
	 * Load and initialize all insights components.
	 */
	public static function init(): void {
		if ( self::$initialized ) {
			return;
		}
		self::$initialized = true;

		$dir = AIME_PLUGIN_DIR . 'includes/insights/';

		require_once $dir . 'class-usage-optin.php';
		require_once $dir . 'class-review-notice.php';
		require_once $dir . 'class-deactivation-feedback.php';

		UsageOptIn::init();

		if ( is_admin() ) {
			ReviewNotice::init();
			DeactivationFeedback::init();
		}
	}
}

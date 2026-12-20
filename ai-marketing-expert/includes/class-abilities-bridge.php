<?php
/**
 * WordPress Abilities API & MCP Bridge.
 *
 * Registers AI Marketing Expert capabilities with WordPress Core's native
 * Abilities API (WP 6.9+ / 7.x), making them automatically discoverable by
 * AI agents (Claude, ChatGPT, Cursor, VS Code, Antigravity) whenever the
 * official WordPress MCP Adapter plugin is active.
 *
 * Zero overhead on WordPress < 6.9 (safely guarded by function_exists checks).
 *
 * @package WPSpace\AiMarketingExpert
 */

namespace WPSpace\AiMarketingExpert;

use WPSpace\AiMarketingExpert\Modules\Seo\Services\OnPageSeoService;
use WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services\AnalyticsQuery;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class AbilitiesBridge {

	public const CATEGORY = 'ai-marketing-expert';

	/**
	 * Hook into WordPress Abilities API initialization if available.
	 */
	public static function init(): void {
		if ( ! function_exists( 'wp_register_ability' ) ) {
			return;
		}

		add_action( 'wp_abilities_api_categories_init', array( __CLASS__, 'register_category' ) );
		add_action( 'wp_abilities_api_init', array( __CLASS__, 'register_abilities' ) );
	}

	/**
	 * Register the AI Marketing Expert ability category.
	 */
	public static function register_category(): void {
		if ( ! function_exists( 'wp_register_ability_category' ) ) {
			return;
		}

		wp_register_ability_category(
			self::CATEGORY,
			array(
				'label'       => __( 'AI Marketing Expert', 'ai-marketing-expert' ),
				'description' => __( 'Site analytics, chatbot leads, email CRM stats, SEO audits, and social media drafts managed by AI Marketing Expert.', 'ai-marketing-expert' ),
			)
		);
	}

	/**
	 * Register all public MCP-ready abilities.
	 */
	public static function register_abilities(): void {
		$admin_perm = array( __CLASS__, 'can_manage' );

		// 1. Get Site Analytics Overview.
		wp_register_ability(
			'ai-marketing-expert/get-site-analytics',
			array(
				'label'               => __( 'Get Site Analytics Overview', 'ai-marketing-expert' ),
				'description'         => __( 'Returns cookieless site traffic metrics (visitors, pageviews, average time on page, top pages, traffic sources, and countries) for a chosen period.', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'properties' => array(
						'period' => array(
							'type'        => 'string',
							'description' => 'Reporting window: today, 3days, 7days, or 30days.',
							'enum'        => array( 'today', '3days', '7days', '30days' ),
							'default'     => '7days',
						),
					),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_get_site_analytics' ),
				'meta'                => self::readonly_meta(),
			)
		);

		// 2. Get Chatbot Leads & Recent Conversations.
		wp_register_ability(
			'ai-marketing-expert/get-chatbot-leads',
			array(
				'label'               => __( 'Get Chatbot Leads & Conversations', 'ai-marketing-expert' ),
				'description'         => __( 'Lists recent AI Chatbot inbox conversations and captured visitor leads (name, email, status, message count, and page URL).', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'properties' => array(
						'limit'      => array(
							'type'        => 'integer',
							'description' => 'Maximum conversations to return (1-50).',
							'minimum'     => 1,
							'maximum'     => 50,
							'default'     => 15,
						),
						'leads_only' => array(
							'type'        => 'boolean',
							'description' => 'When true, return only conversations where a visitor email was captured.',
							'default'     => false,
						),
					),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_get_chatbot_leads' ),
				'meta'                => self::readonly_meta(),
			)
		);

		// 3. Get Email Marketing CRM Summary.
		wp_register_ability(
			'ai-marketing-expert/get-email-stats',
			array(
				'label'               => __( 'Get Email Marketing CRM Stats', 'ai-marketing-expert' ),
				'description'         => __( 'Returns subscriber counts by status and recent email campaign performance (sent, opens, clicks).', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'properties' => array(
						'recent_campaigns' => array(
							'type'        => 'integer',
							'description' => 'Number of recent campaigns to include (1-20).',
							'minimum'     => 1,
							'maximum'     => 20,
							'default'     => 5,
						),
					),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_get_email_stats' ),
				'meta'                => self::readonly_meta(),
			)
		);

		// 4. Run On-Page SEO Audit on a Post/Page.
		wp_register_ability(
			'ai-marketing-expert/run-seo-audit',
			array(
				'label'               => __( 'Run On-Page SEO Audit', 'ai-marketing-expert' ),
				'description'         => __( 'Analyzes a WordPress post or page by ID and returns its SEO score, readability metrics, and actionable recommendations.', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'required'   => array( 'post_id' ),
					'properties' => array(
						'post_id' => array(
							'type'        => 'integer',
							'description' => 'WordPress post or page ID to audit.',
							'minimum'     => 1,
						),
						'keyword' => array(
							'type'        => 'string',
							'description' => 'Optional focus keyword to score against.',
							'default'     => '',
						),
					),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_run_seo_audit' ),
				'meta'                => self::readonly_meta(),
			)
		);

		// 5. List Connected Social Media Accounts.
		wp_register_ability(
			'ai-marketing-expert/list-social-accounts',
			array(
				'label'               => __( 'List Connected Social Media Accounts', 'ai-marketing-expert' ),
				'description'         => __( 'Lists connected Facebook, Instagram, LinkedIn, and X accounts with their account IDs and connection status.', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'properties' => array(),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_list_social_accounts' ),
				'meta'                => self::readonly_meta(),
			)
		);

		// 6. Create Social Media Post Draft (or Scheduled Post).
		wp_register_ability(
			'ai-marketing-expert/create-social-draft',
			array(
				'label'               => __( 'Create Social Media Draft', 'ai-marketing-expert' ),
				'description'         => __( 'Saves a new Social Media post draft (or schedules it) for a connected account ID. Never publishes immediately without review.', 'ai-marketing-expert' ),
				'category'            => self::CATEGORY,
				'input_schema'        => array(
					'type'       => 'object',
					'required'   => array( 'account_id', 'content' ),
					'properties' => array(
						'account_id'   => array(
							'type'        => 'integer',
							'description' => 'Connected social account ID from list-social-accounts.',
							'minimum'     => 1,
						),
						'content'      => array(
							'type'        => 'string',
							'description' => 'Post caption/body text.',
							'minLength'   => 1,
						),
						'hashtags'     => array(
							'type'        => 'string',
							'description' => 'Optional space-separated hashtags.',
							'default'     => '',
						),
						'scheduled_at' => array(
							'type'        => 'string',
							'description' => 'Optional UTC datetime (YYYY-MM-DD HH:MM:SS) to schedule the post; leave empty to save as draft.',
							'default'     => '',
						),
					),
				),
				'output_schema'       => array(
					'type' => 'object',
				),
				'permission_callback' => $admin_perm,
				'execute_callback'    => array( __CLASS__, 'execute_create_social_draft' ),
				'meta'                => array(
					'show_in_rest' => true,
					'public'       => true,
					'mcp'          => array(
						'public' => true,
						'type'   => 'tool',
					),
					'annotations'  => array(
						'readonly'    => false,
						'destructive' => false,
						'idempotent'  => false,
					),
				),
			)
		);
	}

	/**
	 * Shared permission check: require site administrator capability.
	 */
	public static function can_manage(): bool {
		return current_user_can( 'manage_options' );
	}

	/**
	 * Shared metadata for read-only MCP abilities.
	 */
	private static function readonly_meta(): array {
		return array(
			'show_in_rest' => true,
			'public'       => true,
			'mcp'          => array(
				'public' => true,
				'type'   => 'tool',
			),
			'annotations'  => array(
				'readonly'    => true,
				'destructive' => false,
				'idempotent'  => true,
			),
		);
	}

	/* ── Ability Executors ───────────────────────────── */

	public static function execute_get_site_analytics( $input = array() ): array {
		$input  = is_array( $input ) ? $input : array();
		$period = sanitize_text_field( (string) ( $input['period'] ?? '7days' ) );
		if ( ! in_array( $period, array( 'today', '3days', '7days', '30days' ), true ) ) {
			$period = '7days';
		}

		if ( ! class_exists( AnalyticsQuery::class ) ) {
			return array(
				'error' => __( 'Site Analytics module is not active.', 'ai-marketing-expert' ),
			);
		}

		return AnalyticsQuery::get_overview( $period );
	}

	public static function execute_get_chatbot_leads( $input = array() ): array {
		global $wpdb;

		$input      = is_array( $input ) ? $input : array();
		$limit      = max( 1, min( 50, absint( $input['limit'] ?? 15 ) ) );
		$leads_only = ! empty( $input['leads_only'] );
		$table      = $wpdb->prefix . 'aime_chatbot_conversations';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Live admin ability query.
		if ( $leads_only ) {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					"SELECT id, bot_id, visitor_name, visitor_email, status, lead_captured, page_url, started_at, created_at, updated_at
					 FROM %i
					 WHERE visitor_email IS NOT NULL AND visitor_email != ''
					 ORDER BY updated_at DESC
					 LIMIT %d",
					$table,
					$limit
				),
				ARRAY_A
			);
		} else {
			$rows = $wpdb->get_results(
				$wpdb->prepare(
					'SELECT id, bot_id, visitor_name, visitor_email, status, lead_captured, page_url, started_at, created_at, updated_at
					 FROM %i
					 ORDER BY updated_at DESC
					 LIMIT %d',
					$table,
					$limit
				),
				ARRAY_A
			);
		}

		return array(
			'count'         => count( (array) $rows ),
			'conversations' => (array) $rows,
		);
	}

	public static function execute_get_email_stats( $input = array() ): array {
		global $wpdb;

		$input           = is_array( $input ) ? $input : array();
		$campaign_limit  = max( 1, min( 20, absint( $input['recent_campaigns'] ?? 5 ) ) );
		$subs_table      = $wpdb->prefix . 'aime_subscribers';
		$campaigns_table = $wpdb->prefix . 'aime_campaigns';

		// phpcs:disable WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Live admin ability query.
		$total_subs = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(*) FROM %i', $subs_table ) );
		$active_subs = (int) $wpdb->get_var(
			$wpdb->prepare( "SELECT COUNT(*) FROM %i WHERE status = 'subscribed'", $subs_table )
		);
		$campaigns = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT id, title, email_subject, status, recipients_count, scheduled_at, created_at, updated_at
				 FROM %i
				 ORDER BY id DESC
				 LIMIT %d',
				$campaigns_table,
				$campaign_limit
			),
			ARRAY_A
		);
		// phpcs:enable WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

		return array(
			'subscribers' => array(
				'total'  => $total_subs,
				'active' => $active_subs,
			),
			'campaigns'   => (array) $campaigns,
		);
	}

	public static function execute_run_seo_audit( $input = array() ) {
		$input   = is_array( $input ) ? $input : array();
		$post_id = absint( $input['post_id'] ?? 0 );
		$keyword = sanitize_text_field( (string) ( $input['keyword'] ?? '' ) );

		$post = $post_id ? get_post( $post_id ) : null;
		if ( ! $post ) {
			return new \WP_Error( 'post_not_found', __( 'WordPress post or page not found.', 'ai-marketing-expert' ) );
		}

		if ( ! class_exists( OnPageSeoService::class ) ) {
			return new \WP_Error( 'seo_inactive', __( 'SEO Analyzer module is not active.', 'ai-marketing-expert' ) );
		}

		$url      = (string) get_permalink( $post->ID );
		$analyzer = new OnPageSeoService();
		$result   = $analyzer->run_audit( $post->ID, $url, $keyword );

		return array(
			'post_id'  => $post->ID,
			'title'    => $post->post_title,
			'url'      => $url,
			'keyword'  => $keyword,
			'analysis' => $result,
		);
	}

	public static function execute_list_social_accounts(): array {
		global $wpdb;
		$table = $wpdb->prefix . 'aime_social_accounts';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Live admin ability query.
		$rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT id, platform, name, status, token_expires_at, updated_at
				 FROM %i
				 ORDER BY id DESC
				 LIMIT 50',
				$table
			),
			ARRAY_A
		);

		return array(
			'count'    => count( (array) $rows ),
			'accounts' => (array) $rows,
		);
	}

	public static function execute_create_social_draft( $input = array() ) {
		global $wpdb;

		$input        = is_array( $input ) ? $input : array();
		$account_id   = absint( $input['account_id'] ?? 0 );
		$content      = sanitize_textarea_field( (string) ( $input['content'] ?? '' ) );
		$hashtags     = sanitize_textarea_field( (string) ( $input['hashtags'] ?? '' ) );
		$scheduled_at = sanitize_text_field( (string) ( $input['scheduled_at'] ?? '' ) );

		if ( $account_id <= 0 || '' === trim( $content ) ) {
			return new \WP_Error( 'invalid_input', __( 'Both account_id and content are required.', 'ai-marketing-expert' ) );
		}

		$accounts_table = $wpdb->prefix . 'aime_social_accounts';
		$posts_table    = $wpdb->prefix . 'aime_social_posts';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Verify target social account exists.
		$account = $wpdb->get_row(
			$wpdb->prepare( 'SELECT id, platform, name, status FROM %i WHERE id = %d', $accounts_table, $account_id )
		);
		if ( ! $account ) {
			return new \WP_Error( 'account_not_found', __( 'Social account not found.', 'ai-marketing-expert' ) );
		}

		$now    = current_time( 'mysql', true );
		$status = '' !== $scheduled_at ? 'scheduled' : 'draft';

		// phpcs:ignore WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching -- Insert new social draft via Abilities API.
		$inserted = $wpdb->insert(
			$posts_table,
			array(
				'account_id'   => $account_id,
				'content'      => $content,
				'media_urls'   => '[]',
				'hashtags'     => $hashtags,
				'status'       => $status,
				'scheduled_at' => '' !== $scheduled_at ? $scheduled_at : null,
				'ai_generated' => 1,
				'source_type'  => 'mcp_ability',
				'created_at'   => $now,
				'updated_at'   => $now,
			)
		);

		if ( false === $inserted ) {
			return new \WP_Error( 'db_insert_failed', __( 'Could not save social post draft.', 'ai-marketing-expert' ) );
		}

		return array(
			'post_id'      => (int) $wpdb->insert_id,
			'account_id'   => $account_id,
			'platform'     => (string) $account->platform,
			'account_name' => (string) $account->name,
			'status'       => $status,
			'scheduled_at' => '' !== $scheduled_at ? $scheduled_at : null,
		);
	}
}

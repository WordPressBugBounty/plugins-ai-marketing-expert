<?php
/**
 * Email Marketing Pro REST Controller.
 *
 * @package WPSpace\AiMarketingExpert\Modules\EmailMarketing\Controllers
 */

// phpcs:disable WordPress.DB.PreparedSQL.InterpolatedNotPrepared, WordPress.DB.PreparedSQL.NotPrepared, WordPress.DB.DirectDatabaseQuery.DirectQuery, WordPress.DB.DirectDatabaseQuery.NoCaching

namespace WPSpace\AiMarketingExpert\Modules\EmailMarketing\Controllers;

use WPSpace\AiMarketingExpert\AiProvider;
use WPSpace\AiMarketingExpert\EmailValidator;
use WPSpace\AiMarketingExpert\Modules\EmailMarketing\Services\B2bScraperService;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EmailProController extends SubscriberController {


	/**
	 * Get Deliverability & Bounce Shield configuration.
	 */
	public function get_deliverability_settings( \WP_REST_Request $request ): \WP_REST_Response {
		$imap_settings = get_option( 'aime_bounce_imap_settings', array() );
		$token         = get_option( 'aime_webhook_token', '' );
		if ( empty( $token ) ) {
			$token = wp_generate_password( 32, false );
			update_option( 'aime_webhook_token', $token, false );
		}

		$connections        = \WPSpace\AiMarketingExpert\SmtpProvider::get_connections();
		$imap_mailbox_count = 0;
		$cloud_esp_count    = 0;
		$active_providers   = array();
		$primary_conn       = null;
		$total_smtp_count   = 0;

		foreach ( $connections as $conn ) {
			if ( ! empty( $conn['is_primary'] ) && null === $primary_conn ) {
				$primary_conn = $conn;
			}
			if ( empty( $conn['enabled'] ) ) {
				continue;
			}
			$provider = $conn['provider'] ?? '';
			if ( 'wp_mail' !== $provider ) {
				$total_smtp_count++;
			}
			if ( in_array( $provider, array( 'brevo', 'sendgrid', 'mailgun', 'amazon_ses' ), true ) ) {
				if ( ! in_array( $provider, $active_providers, true ) ) {
					$active_providers[] = $provider;
					$cloud_esp_count++;
				}
			}
			if ( ! empty( $conn['bounce_imap']['enabled'] ) ) {
				$imap_mailbox_count++;
			}
		}

		if ( null === $primary_conn && ! empty( $connections ) ) {
			$primary_conn = $connections[0];
		}

		$primary_has_imap = ! empty( $primary_conn['bounce_imap']['enabled'] );

		$has_legacy_imap = ! empty( $imap_settings['enabled'] ) && ! empty( $imap_settings['host'] );
		if ( $has_legacy_imap && 0 === $imap_mailbox_count ) {
			$imap_mailbox_count = 1;
		}

		global $wpdb;
		$subscribers_table = $wpdb->prefix . 'aime_subscribers';
		$total_bounced     = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT COUNT(id) FROM %i WHERE status = %s', $subscribers_table, 'bounced' ) );

		return new \WP_REST_Response( array(
			'preflight_mx_check'     => (bool) get_option( 'aime_preflight_mx_check', true ),
			'auto_sync_esp'          => (bool) get_option( 'aime_auto_sync_esp', true ),
			'esp_sync_interval'      => get_option( 'aime_esp_sync_interval', 'daily' ),
			'last_esp_sync'          => get_option( 'aime_esp_last_sync_timestamp', '' ),
			'total_bounced'          => $total_bounced,
			'imap_mailbox_count'     => $imap_mailbox_count,
			'cloud_esp_count'        => $cloud_esp_count,
			'active_esp_names'       => $active_providers,
			'primary_smtp_name'      => $primary_conn['name'] ?? '',
			'primary_smtp_provider'  => $primary_conn['provider'] ?? '',
			'primary_smtp_has_imap'  => $primary_has_imap,
			'total_smtp_count'       => $total_smtp_count,
			'has_legacy_imap'        => $has_legacy_imap,
			'imap_enabled'           => ! empty( $imap_settings['enabled'] ),
			'imap_host'              => sanitize_text_field( $imap_settings['host'] ?? '' ),
			'imap_port'              => absint( $imap_settings['port'] ?? 993 ),
			'imap_encryption'        => sanitize_text_field( $imap_settings['encryption'] ?? 'ssl' ),
			'imap_username'          => sanitize_text_field( $imap_settings['username'] ?? '' ),
			'imap_has_password'      => ! empty( $imap_settings['password'] ),
			'imap_delete_after'      => ! empty( $imap_settings['delete_after_process'] ),
			'webhook_bounce_url'     => rest_url( 'aime/v1/email/webhook/bounce' ),
			'webhook_token'          => $token,
		) );
	}

	/**
	 * Save Deliverability & Bounce Shield configuration.
	 */
	public function save_deliverability_settings( \WP_REST_Request $request ): \WP_REST_Response {
		if ( $request->has_param( 'preflight_mx_check' ) ) {
			update_option( 'aime_preflight_mx_check', (bool) $request->get_param( 'preflight_mx_check' ), false );
		}

		if ( $request->has_param( 'auto_sync_esp' ) ) {
			update_option( 'aime_auto_sync_esp', (bool) $request->get_param( 'auto_sync_esp' ), false );
		}

		if ( $request->has_param( 'esp_sync_interval' ) ) {
			update_option( 'aime_esp_sync_interval', sanitize_text_field( $request->get_param( 'esp_sync_interval' ) ), false );
		}

		$current_imap = get_option( 'aime_bounce_imap_settings', array() );
		$new_imap     = array(
			'enabled'              => (bool) ( $request->get_param( 'imap_enabled' ) ?? ( $current_imap['enabled'] ?? false ) ),
			'host'                 => sanitize_text_field( $request->get_param( 'imap_host' ) ?? ( $current_imap['host'] ?? '' ) ),
			'port'                 => absint( $request->get_param( 'imap_port' ) ?? ( $current_imap['port'] ?? 993 ) ),
			'encryption'           => sanitize_text_field( $request->get_param( 'imap_encryption' ) ?? ( $current_imap['encryption'] ?? 'ssl' ) ),
			'username'             => sanitize_text_field( $request->get_param( 'imap_username' ) ?? ( $current_imap['username'] ?? '' ) ),
			'delete_after_process' => (bool) ( $request->get_param( 'imap_delete_after' ) ?? ( $current_imap['delete_after_process'] ?? false ) ),
			'password'             => $current_imap['password'] ?? '',
		);

		$new_pass = (string) ( $request->get_param( 'imap_password' ) ?? '' );
		if ( '' !== trim( $new_pass ) ) {
			$new_imap['password'] = \WPSpace\AiMarketingExpert\Encryption::encrypt( $new_pass );
		}

		update_option( 'aime_bounce_imap_settings', $new_imap, false );

		return new \WP_REST_Response( array( 'message' => __( 'Deliverability settings saved successfully.', 'ai-marketing-expert' ) ) );
	}

	/**
	 * Test IMAP connection endpoint.
	 */
	public function test_imap_endpoint( \WP_REST_Request $request ): \WP_REST_Response {
		$current_imap = get_option( 'aime_bounce_imap_settings', array() );
		$password     = (string) ( $request->get_param( 'password' ) ?? '' );
		$conn_id      = sanitize_key( $request->get_param( 'connection_id' ) ?: $request->get_param( 'id' ) );

		if ( $conn_id && ( empty( $password ) || \WPSpace\AiMarketingExpert\SmtpProvider::PASSWORD_MASK === $password ) ) {
			foreach ( \WPSpace\AiMarketingExpert\SmtpProvider::get_connections() as $conn ) {
				if ( ( $conn['id'] ?? '' ) === $conn_id ) {
					if ( ! empty( $conn['bounce_imap']['password'] ) ) {
						$password = \WPSpace\AiMarketingExpert\Encryption::decrypt( $conn['bounce_imap']['password'] );
					} elseif ( ! empty( $conn['smtp_password'] ) ) {
						$password = \WPSpace\AiMarketingExpert\Encryption::decrypt( $conn['smtp_password'] );
					}
					break;
				}
			}
		}

		if ( empty( $password ) && ! empty( $current_imap['password'] ) ) {
			$password = \WPSpace\AiMarketingExpert\Encryption::decrypt( $current_imap['password'] );
		}

		$config = array(
			'host'       => sanitize_text_field( $request->get_param( 'host' ) ?: ( $current_imap['host'] ?? '' ) ),
			'port'       => absint( $request->get_param( 'port' ) ?: ( $current_imap['port'] ?? 993 ) ),
			'encryption' => sanitize_text_field( $request->get_param( 'encryption' ) ?: ( $current_imap['encryption'] ?? 'ssl' ) ),
			'username'   => sanitize_text_field( $request->get_param( 'username' ) ?: ( $current_imap['username'] ?? '' ) ),
			'password'   => $password,
		);

		$result = \WPSpace\AiMarketingExpert\PureImapClient::test_connection( $config );

		return new \WP_REST_Response( $result );
	}

	/**
	 * Trigger manual Cloud ESP suppression sync endpoint.
	 */
	public function sync_esp_endpoint( \WP_REST_Request $request ): \WP_REST_Response {
		try {
			$result = \WPSpace\AiMarketingExpert\Modules\EmailMarketing\Services\CloudEspSyncService::sync_all();
		} catch ( \Throwable $t ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => sprintf(
					/* translators: %s: error message */
					__( 'Sync encountered an error: %s', 'ai-marketing-expert' ),
					$t->getMessage()
				),
				'details' => array(
					'total_synced'  => 0,
					'total_bounced' => 0,
					'errors'        => array( $t->getMessage() ),
				),
			), 500 );
		}

		$errors = array();
		if ( ! empty( $result['details']['imap_mailboxes']['errors'] ) ) {
			$errors = (array) $result['details']['imap_mailboxes']['errors'];
		}

		$notice_message = sprintf(
			/* translators: 1: total events fetched, 2: total bounced quarantined */
			__( 'Sync complete. Processed %1$d events/emails, quarantined %2$d dead addresses.', 'ai-marketing-expert' ),
			$result['total_synced'],
			$result['total_bounced']
		);

		if ( ! empty( $errors ) ) {
			$notice_message .= ' ' . sprintf(
				/* translators: %s: error details */
				__( '(Notices: %s)', 'ai-marketing-expert' ),
				implode( '; ', array_slice( $errors, 0, 2 ) )
			);
		}

		return new \WP_REST_Response( array(
			'success' => true,
			'message' => $notice_message,
			'details' => $result,
		) );
	}

	/* ================================================================
	 *  B2B LEAD FINDER / PROSPECTING
	 * ============================================================= */

	/**
	 * Get current B2B Lead Finder usage and quota limits.
	 *
	 * @return array
	 */
	public static function get_lead_quota(): array {
		return array(
			'daily_used'      => 0,
			'daily_limit'     => -1,
			'monthly_used'    => 0,
			'monthly_limit'   => -1,
			'remaining_today' => -1,
			'can_search'      => true,
			'can_import'      => true,
		);
	}

	/**
	 * Increment free leads usage counter.
	 *
	 * @param int $count Number of leads to increment.
	 */
	public static function increment_lead_usage( int $count = 1 ): void {
		// Fully unlocked for WordPress.org compliance.
	}

	/**
	 * REST Endpoint: Get current B2B Lead Finder quota.
	 */
	public function get_lead_quota_endpoint( \WP_REST_Request $request ): \WP_REST_Response {
		return new \WP_REST_Response( self::get_lead_quota() );
	}

	/**
	 * Search for prospective B2B leads using AI heuristics & DNS verification.
	 */
	public function search_leads( \WP_REST_Request $request ): \WP_REST_Response {
		$quota = self::get_lead_quota();

		$industry     = sanitize_text_field( $request->get_param( 'industry' ) ?? '' );
		$role         = sanitize_text_field( $request->get_param( 'role' ) ?? '' );
		$location     = sanitize_text_field( $request->get_param( 'location' ) ?? '' );
		$company_size = sanitize_text_field( $request->get_param( 'company_size' ) ?? '' );
		$keyword      = sanitize_text_field( $request->get_param( 'keyword' ) ?? '' );
		$raw_per_page = $request->get_param( 'per_page' );
		$raw_limit    = $request->get_param( 'limit' );
		$limit        = ( null !== $raw_per_page && '' !== $raw_per_page ) ? absint( $raw_per_page ) : absint( $raw_limit ?: 10 );
		$limit        = min( 50, max( 3, $limit ?: 10 ) );

		$page = max( 1, absint( $request->get_param( 'page' ) ?: 1 ) );

		if ( empty( $industry ) && empty( $role ) && empty( $keyword ) ) {
			return new \WP_REST_Response( array(
				'message' => __( 'Please specify at least an industry, job role, or keyword to search leads.', 'ai-marketing-expert' ),
			), 400 );
		}

		$criteria = array(
			'industry'     => $industry,
			'role'         => $role,
			'location'     => $location,
			'company_size' => $company_size,
			'keyword'      => $keyword,
		);

		$result = B2bScraperService::discover_leads( $criteria, $page, $limit );
		$result['quota'] = self::get_lead_quota();

		return new \WP_REST_Response( $result );
	}

	/**
	 * Import verified prospective leads into the subscriber CRM.
	 */
	public function import_leads( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$subscribers_table = $wpdb->prefix . 'aime_subscribers';
		$now               = current_time( 'mysql', true );

		$raw_leads = $request->get_param( 'leads' );
		if ( ! is_array( $raw_leads ) || empty( $raw_leads ) ) {
			return new \WP_REST_Response( array( 'message' => __( 'No leads provided to import.', 'ai-marketing-expert' ) ), 400 );
		}

		$list_id   = absint( $request->get_param( 'list_id' ) ?: 0 );
		$tag_names = $request->get_param( 'tag_names' );
		$tag_ids   = ( is_array( $tag_names ) && ! empty( $tag_names ) ) ? $this->resolve_tag_names( $tag_names ) : array();

		$imported = 0;
		$updated  = 0;
		$invalid  = 0;

		foreach ( $raw_leads as $lead ) {
			if ( ! is_array( $lead ) ) {
				continue;
			}
			$email = sanitize_email( $lead['email'] ?? '' );
			if ( ! is_email( $email ) ) {
				$invalid++;
				continue;
			}

			// Validate with EmailValidator.
			$val_check = EmailValidator::validate( $email, 'import' );
			if ( is_wp_error( $val_check ) ) {
				$invalid++;
				continue;
			}

			$first_name = sanitize_text_field( $lead['first_name'] ?? '' );
			$last_name  = sanitize_text_field( $lead['last_name'] ?? '' );
			$company    = sanitize_text_field( $lead['company'] ?? '' );
			$title      = sanitize_text_field( $lead['title'] ?? '' );
			$website    = esc_url_raw( $lead['website'] ?? '' );

			$existing = $wpdb->get_row( $wpdb->prepare( 'SELECT id, status FROM %i WHERE email = %s', $subscribers_table, $email ) );
			if ( $existing ) {
				$sub_id      = (int) $existing->id;
				$update_data = array( 'updated_at' => $now );
				if ( $first_name ) {
					$update_data['first_name'] = $first_name;
				}
				if ( $last_name ) {
					$update_data['last_name'] = $last_name;
				}
				$wpdb->update( $subscribers_table, $update_data, array( 'id' => $sub_id ) );
				$updated++;
			} else {
				$insert_data = array(
					'email'      => $email,
					'first_name' => $first_name,
					'last_name'  => $last_name,
					'status'     => 'subscribed',
					'source'     => 'lead_finder',
					'hash'       => md5( $email . wp_generate_uuid4() ),
					'created_at' => $now,
					'updated_at' => $now,
				);
				$ok = $wpdb->insert( $subscribers_table, $insert_data );
				if ( ! $ok ) {
					$invalid++;
					continue;
				}
				$sub_id = (int) $wpdb->insert_id;
				$imported++;
				$this->log_activity( $sub_id, 'created', 'Imported via B2B Lead Finder' );
			}

			// Save custom metadata.
			$meta_fields = array();
			if ( $company ) {
				$meta_fields['company'] = $company;
			}
			if ( $title ) {
				$meta_fields['job_title'] = $title;
			}
			if ( $website ) {
				$meta_fields['website'] = $website;
			}
			if ( ! empty( $meta_fields ) ) {
				$this->save_meta( $sub_id, $meta_fields );
			}

			// Attach to list.
			if ( $list_id > 0 ) {
				$this->sync_pivot( $sub_id, array( $list_id ), 'list' );
			}

			// Attach tags.
			if ( ! empty( $tag_ids ) ) {
				$this->sync_pivot( $sub_id, $tag_ids, 'tag' );
			}
		}

		if ( $imported > 0 ) {
			self::increment_lead_usage( $imported );
		}

		return new \WP_REST_Response( array(
			'imported' => $imported,
			'updated'  => $updated,
			'invalid'  => $invalid,
			'quota'    => self::get_lead_quota(),
			'message'  => sprintf(
				/* translators: 1: imported count, 2: updated count */
				__( '%1$d leads imported, %2$d existing contacts updated.', 'ai-marketing-expert' ),
				$imported,
				$updated
			),
		) );
	}

	/* ================================================================
	 *  B2B LEAD AUTOPILOT PIPELINE
	 * ============================================================= */

	/**
	 * Get current Autopilot configuration and execution statistics.
	 */
	public function get_autopilot_config( \WP_REST_Request $request ): \WP_REST_Response {
		$config = get_option( 'aime_lead_autopilot_config', array() );
		$defaults = array(
			'enabled'            => false,
			'mode'               => 'filters', // 'filters' | 'prompt'
			'industry'           => '',
			'role'               => '',
			'location'           => '',
			'company_size'       => '',
			'keyword'            => '',
			'prompt'             => '',
			'daily_target'       => 25,
			'target_list_id'     => 0,
			'tag_names'          => array( 'AI-Autopilot' ),
			'last_run'           => null,
			'last_result'        => null,
			'total_imported'     => 0,
			'total_skipped_dup'  => 0,
			'total_skipped_mx'   => 0,
		);

		$merged = array_merge( $defaults, is_array( $config ) ? $config : array() );
		$merged['page_pointer'] = B2bScraperService::get_autopilot_page_pointer( $merged );

		return new \WP_REST_Response( $merged );
	}

	/**
	 * Save Autopilot configuration.
	 */
	public function save_autopilot_config( \WP_REST_Request $request ): \WP_REST_Response {
		$current = get_option( 'aime_lead_autopilot_config', array() );
		$current = is_array( $current ) ? $current : array();

		$enabled      = (bool) $request->get_param( 'enabled' );
		$mode         = sanitize_text_field( $request->get_param( 'mode' ) ?: 'filters' );
		$industry     = sanitize_text_field( $request->get_param( 'industry' ) ?? '' );
		$role         = sanitize_text_field( $request->get_param( 'role' ) ?? '' );
		$location     = sanitize_text_field( $request->get_param( 'location' ) ?? '' );
		$company_size = sanitize_text_field( $request->get_param( 'company_size' ) ?? '' );
		$keyword      = sanitize_text_field( $request->get_param( 'keyword' ) ?? '' );
		$prompt       = sanitize_textarea_field( $request->get_param( 'prompt' ) ?? '' );
		$daily_target = min( 500, max( 5, absint( $request->get_param( 'daily_target' ) ?: 25 ) ) );
		$target_list  = absint( $request->get_param( 'target_list_id' ) ?: 0 );

		$raw_tags = $request->get_param( 'tag_names' );
		if ( is_string( $raw_tags ) ) {
			$tag_names = array_filter( array_map( 'trim', explode( ',', $raw_tags ) ) );
		} elseif ( is_array( $raw_tags ) ) {
			$tag_names = array_filter( array_map( 'sanitize_text_field', $raw_tags ) );
		} else {
			$tag_names = array( 'AI-Autopilot' );
		}

		$new_config = array_merge( $current, array(
			'enabled'        => $enabled,
			'mode'           => in_array( $mode, array( 'filters', 'prompt' ), true ) ? $mode : 'filters',
			'industry'       => $industry,
			'role'           => $role,
			'location'       => $location,
			'company_size'   => $company_size,
			'keyword'        => $keyword,
			'prompt'         => $prompt,
			'daily_target'   => $daily_target,
			'target_list_id' => $target_list,
			'tag_names'      => array_values( $tag_names ),
		) );

		update_option( 'aime_lead_autopilot_config', $new_config );

		return new \WP_REST_Response( array(
			'success' => true,
			'message' => __( 'Autopilot configuration saved successfully.', 'ai-marketing-expert' ),
			'config'  => $new_config,
		) );
	}

	/**
	 * Trigger manual test run of the Autopilot pipeline.
	 */
	public function run_autopilot( \WP_REST_Request $request ): \WP_REST_Response {
		$config = get_option( 'aime_lead_autopilot_config', array() );
		if ( ! is_array( $config ) ) {
			$config = array();
		}

		// Support direct execution using parameters passed in the request body
		$param_role     = $request->get_param( 'role' );
		$param_industry = $request->get_param( 'industry' );
		$param_keyword  = $request->get_param( 'keyword' );
		$param_prompt   = $request->get_param( 'prompt' );

		if ( null !== $param_role || null !== $param_industry || null !== $param_keyword || null !== $param_prompt ) {
			$config = array(
				'enabled'        => (bool) ( $request->get_param( 'enabled' ) ?? ( $config['enabled'] ?? true ) ),
				'mode'           => sanitize_text_field( $request->get_param( 'mode' ) ?? ( $config['mode'] ?? 'filters' ) ),
				'industry'       => sanitize_text_field( $param_industry ?? ( $config['industry'] ?? '' ) ),
				'role'           => sanitize_text_field( $param_role ?? ( $config['role'] ?? '' ) ),
				'location'       => sanitize_text_field( $request->get_param( 'location' ) ?? ( $config['location'] ?? '' ) ),
				'company_size'   => sanitize_text_field( $request->get_param( 'company_size' ) ?? ( $config['company_size'] ?? '' ) ),
				'keyword'        => sanitize_text_field( $param_keyword ?? ( $config['keyword'] ?? '' ) ),
				'prompt'         => sanitize_textarea_field( $param_prompt ?? ( $config['prompt'] ?? '' ) ),
				'daily_target'   => min( 250, max( 5, absint( $request->get_param( 'daily_target' ) ?: ( $config['daily_target'] ?? 25 ) ) ) ),
				'target_list_id' => absint( $request->get_param( 'target_list_id' ) ?: ( $config['target_list_id'] ?? 0 ) ),
				'tag_names'      => sanitize_text_field( $request->get_param( 'tag_names' ) ?? ( $config['tag_names'] ?? 'AI-Autopilot' ) ),
			);
			update_option( 'aime_lead_autopilot_config', $config );
		}

		$has_filter_rules = ! empty( $config['industry'] ) || ! empty( $config['role'] ) || ! empty( $config['keyword'] );
		$has_prompt_rules = ( 'prompt' === ( $config['mode'] ?? '' ) ) && ! empty( $config['prompt'] );

		if ( ! $has_filter_rules && ! $has_prompt_rules ) {
			return new \WP_REST_Response( array(
				'message' => __( 'Autopilot is not configured yet. Please select at least an Industry, Job Role, Keyword, or AI Prompt.', 'ai-marketing-expert' ),
			), 400 );
		}

		$result = $this->execute_autopilot_pipeline( $config, true );

		return new \WP_REST_Response( array(
			'success' => true,
			'result'  => $result,
			'message' => sprintf(
				/* translators: 1: imported count, 2: skipped duplicates, 3: skipped MX */
				__( 'Autopilot completed! %1$d verified leads imported, %2$d duplicates skipped, %3$d unverified domains skipped.', 'ai-marketing-expert' ),
				$result['imported'] ?? 0,
				$result['skipped_duplicates'] ?? 0,
				$result['skipped_mx'] ?? 0
			),
		) );
	}

	/**
	 * Reset persistent Autopilot page pointer back to Page 1.
	 */
	public function reset_autopilot_pointer( \WP_REST_Request $request ): \WP_REST_Response {
		$config = get_option( 'aime_lead_autopilot_config', array() );
		$config = is_array( $config ) ? $config : array();

		B2bScraperService::reset_autopilot_page_pointer( $config );

		return new \WP_REST_Response( array(
			'success'      => true,
			'message'      => __( 'Autopilot page pointer reset to Page 1.', 'ai-marketing-expert' ),
			'page_pointer' => 1,
		) );
	}

	/**
	 * Invoked daily by WP-Cron scheduler.
	 */
	public function run_scheduled_autopilot(): void {
		$config = get_option( 'aime_lead_autopilot_config', array() );
		if ( ! is_array( $config ) || empty( $config['enabled'] ) ) {
			return;
		}

		$this->execute_autopilot_pipeline( $config, false );
	}

	/**
	 * Core Autopilot Pipeline with persistent pagination, pre-CRM deduplication & DNS MX verification.
	 */
	public function execute_autopilot_pipeline( array $config, bool $force = false ): array {
		global $wpdb;
		$subscribers_table = $wpdb->prefix . 'aime_subscribers';
		$now               = current_time( 'mysql', true );

		$daily_target = min( 500, max( 5, absint( $config['daily_target'] ?? 25 ) ) );
		$target_list  = absint( $config['target_list_id'] ?? 0 );
		$tag_names    = (array) ( $config['tag_names'] ?? array( 'AI-Autopilot' ) );
		$tag_ids      = ! empty( $tag_names ) ? $this->resolve_tag_names( $tag_names ) : array();

		$imported_count           = 0;
		$skipped_duplicates_count = 0;
		$skipped_mx_count         = 0;
		$attempt                  = 0;
		$max_attempts             = 5;
		$seen_domains             = array();

		// Fetch current persistent page pointer
		$current_page = B2bScraperService::get_autopilot_page_pointer( $config );

		while ( $imported_count < $daily_target && $attempt < $max_attempts ) {
			$attempt++;
			$needed = $daily_target - $imported_count;
			// Request a sensible batch with buffer for invalid MX or duplicates.
			$batch_limit = min( 25, max( 5, $needed + 5 ) );

			// Call B2bScraperService::discover_leads with current_page and exclusions
			$discovery = B2bScraperService::discover_leads(
				$config,
				$current_page,
				$batch_limit,
				array_keys( $seen_domains )
			);

			$leads = $discovery['items'] ?? array();
			if ( empty( $leads ) ) {
				// Try advancing page pointer even if empty, to avoid getting stuck on a dry page
				$current_page = B2bScraperService::advance_autopilot_page_pointer( $config, $current_page );
				continue;
			}

			foreach ( $leads as $item ) {
				if ( $imported_count >= $daily_target ) {
					break 2;
				}
				if ( ! is_array( $item ) ) {
					continue;
				}

				$email = sanitize_email( $item['email'] ?? '' );
				if ( ! is_email( $email ) ) {
					continue;
				}

				$domain = strtolower( trim( (string) ( $item['domain'] ?? '' ) ) );
				if ( empty( $domain ) && false !== strpos( $email, '@' ) ) {
					$parts  = explode( '@', $email );
					$domain = (string) end( $parts );
				}
				$domain = preg_replace( '#^https?://#i', '', $domain );
				$domain = trim( $domain, '/' );

				if ( isset( $seen_domains[ $domain ] ) ) {
					$skipped_duplicates_count++;
					continue;
				}
				$seen_domains[ $domain ] = true;

				// 1. Live DNS MX Deliverability Verification.
				if ( empty( $item['mx_verified'] ) && ! EmailValidator::has_mailable_domain( $domain ) ) {
					$skipped_mx_count++;
					continue;
				}

				// 2. Multi-tier CRM Deduplication Check (all statuses).
				if ( ! empty( $item['is_in_crm'] ) || B2bScraperService::is_domain_in_crm( $domain ) ) {
					$skipped_duplicates_count++;
					continue;
				}

				$existing_id = (int) $wpdb->get_var( $wpdb->prepare( 'SELECT id FROM %i WHERE email = %s', $subscribers_table, $email ) );
				if ( $existing_id > 0 ) {
					$skipped_duplicates_count++;
					continue;
				}

				// 3. Ingest Fresh Verified Lead.
				$first_name = sanitize_text_field( $item['first_name'] ?? '' );
				$last_name  = sanitize_text_field( $item['last_name'] ?? '' );
				$company    = sanitize_text_field( $item['company'] ?? '' );
				$title      = sanitize_text_field( $item['title'] ?? '' );
				$website    = esc_url_raw( $item['website'] ?? ( $domain ? "https://{$domain}" : '' ) );

				$insert_data = array(
					'email'      => $email,
					'first_name' => $first_name,
					'last_name'  => $last_name,
					'status'     => 'subscribed',
					'source'     => 'lead_autopilot',
					'hash'       => md5( $email . wp_generate_uuid4() ),
					'created_at' => $now,
					'updated_at' => $now,
				);

				$ok = $wpdb->insert( $subscribers_table, $insert_data );
				if ( ! $ok ) {
					continue;
				}

				$sub_id = (int) $wpdb->insert_id;
				$imported_count++;

				// Store custom metadata.
				$meta = array();
				if ( $company ) {
					$meta['company'] = $company;
				}
				if ( $title ) {
					$meta['job_title'] = $title;
				}
				if ( $website ) {
					$meta['website'] = $website;
				}
				if ( ! empty( $item['phone'] ) ) {
					$meta['phone'] = sanitize_text_field( $item['phone'] );
				}
				if ( ! empty( $meta ) ) {
					$this->save_meta( $sub_id, $meta );
				}

				// Attach to target list & fire automation funnel trigger.
				if ( $target_list > 0 ) {
					$this->sync_pivot( $sub_id, array( $target_list ), 'list' );
					do_action( 'aime_subscriber_list_added', $sub_id, $target_list, 'list' );
				}

				// Attach tags & fire tag trigger.
				if ( ! empty( $tag_ids ) ) {
					$this->sync_pivot( $sub_id, $tag_ids, 'tag' );
					do_action( 'aime_subscriber_tag_added', $sub_id, $tag_ids[0], 'tag' );
				}

				$this->log_activity( $sub_id, 'created', 'Imported via B2B Lead Autopilot' );
			}

			// Advance page pointer for next batch or next scheduled day
			$current_page = B2bScraperService::advance_autopilot_page_pointer( $config, $current_page );
		}

		// Update option with latest run metrics.
		$config['last_run']           = $now;
		$config['last_result']        = array(
			'imported'           => $imported_count,
			'skipped_duplicates' => $skipped_duplicates_count,
			'skipped_mx'         => $skipped_mx_count,
			'status'             => 'completed',
			'page_pointer'       => $current_page,
			'timestamp'          => time(),
		);
		$config['total_imported']     = ( $config['total_imported'] ?? 0 ) + $imported_count;
		$config['total_skipped_dup']  = ( $config['total_skipped_dup'] ?? 0 ) + $skipped_duplicates_count;
		$config['total_skipped_mx']   = ( $config['total_skipped_mx'] ?? 0 ) + $skipped_mx_count;

		update_option( 'aime_lead_autopilot_config', $config );

		return array(
			'imported'           => $imported_count,
			'skipped_duplicates' => $skipped_duplicates_count,
			'skipped_mx'         => $skipped_mx_count,
			'target'             => $daily_target,
			'page_pointer'       => $current_page,
			'timestamp'          => $now,
		);
	}


	/* ── A/B VARIANT ──────────────────────────────────── */

	public function create_variant( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$p         = $wpdb->prefix;
		$parent_id = absint( $request->get_param( 'id' ) );
		$parent    = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$p}aime_campaigns WHERE id = %d", $parent_id ), ARRAY_A );

		if ( ! $parent ) {
			return new \WP_REST_Response( array( 'message' => __( 'Parent campaign not found.', 'ai-marketing-expert' ) ), 404 );
		}

		unset( $parent['id'] );
		$parent['parent_id']     = $parent_id;
		$parent['title']         = $parent['title'] . ' (Variant)';
		$parent['email_subject'] = sanitize_text_field( $request->get_param( 'email_subject' ) ?? $parent['email_subject'] );
		$parent['status']        = 'draft';
		$parent['created_at']    = current_time( 'mysql', true );
		$parent['updated_at']    = null;
		$parent['recipients_count'] = 0;

		$wpdb->insert( "{$p}aime_campaigns", $parent );
		return new \WP_REST_Response( array( 'id' => (int) $wpdb->insert_id, 'message' => __( 'A/B variant created.', 'ai-marketing-expert' ) ), 201 );
	}


	/* ── A/B TEST ANALYSIS ───────────────────────────── */

	public function ab_test_analysis( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$p  = $wpdb->prefix;
		$id = absint( $request->get_param( 'id' ) );

		// Get parent + variants.
		$parent = $wpdb->get_row( $wpdb->prepare( "SELECT * FROM {$p}aime_campaigns WHERE id = %d", $id ) );
		if ( ! $parent ) {
			return new \WP_REST_Response( array( 'message' => __( 'Campaign not found.', 'ai-marketing-expert' ) ), 404 );
		}

		$variants = $wpdb->get_results(
			$wpdb->prepare( "SELECT * FROM {$p}aime_campaigns WHERE parent_id = %d", $id )
		);

		$all = array_merge( array( $parent ), $variants );
		$data = array();

		foreach ( $all as $c ) {
			$stats = $wpdb->get_row( $wpdb->prepare(
				"SELECT COUNT(*) AS sent,
					SUM(CASE WHEN is_open = 1 THEN 1 ELSE 0 END) AS opened,
					SUM(CASE WHEN click_counter > 0 THEN 1 ELSE 0 END) AS clicks
				 FROM {$p}aime_campaign_emails WHERE campaign_id = %d AND status = 'sent'",
				$c->id
			) );

			$sent = (int) ( $stats->sent ?? 0 );
			$data[] = array(
				'id'         => $c->id,
				'title'      => $c->title,
				'subject'    => $c->email_subject,
				'sent'       => $sent,
				'opened'     => (int) ( $stats->opened ?? 0 ),
				'clicks'     => (int) ( $stats->clicks ?? 0 ),
				'open_rate'  => $sent > 0 ? round( ( (int) $stats->opened / $sent ) * 100, 1 ) : 0,
				'click_rate' => $sent > 0 ? round( ( (int) $stats->clicks / $sent ) * 100, 1 ) : 0,
			);
		}

		$prompt = "You are a data-driven email marketing analyst. Analyze this A/B test result and declare a winner.\n\n"
			. "Variants: " . wp_json_encode( $data ) . "\n\n"
			. "Return a JSON object:\n"
			. "- \"winner_id\": number (campaign id of the winner)\n"
			. "- \"confidence\": 'low' | 'medium' | 'high'\n"
			. "- \"reason\": 2-sentence explanation\n"
			. "- \"recommendations\": array of 2-3 action items\n"
			. "- \"statistical_note\": string (note about sample size or significance)\n"
			. "Return ONLY the JSON object. No thinking, no reasoning, no commentary.";

		$result = AiProvider::generate( $prompt, 'text', 2048 );

		if ( ! $result['success'] ) {
			return new \WP_REST_Response( array( 'message' => __( 'AI generation failed.', 'ai-marketing-expert' ) ), 500 );
		}

		$analysis = $this->parse_json_response( $result['content'] );

		return new \WP_REST_Response( array(
			'variants' => $data,
			'analysis' => $analysis ?: array( 'raw' => $result['content'] ),
		) );
	}

}

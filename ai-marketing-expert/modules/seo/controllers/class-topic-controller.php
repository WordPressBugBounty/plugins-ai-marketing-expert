<?php
/**
 * SEO Module — Topic Controller (Topical Authority map CRUD + AI generation).
 *
 * @package WPSpace\AiMarketingExpert\Modules\Seo\Controllers
 */

namespace WPSpace\AiMarketingExpert\Modules\Seo\Controllers;

use WPSpace\AiMarketingExpert\Modules\Seo\Services\TopicalAuthorityService;
use WPSpace\AiMarketingExpert\Modules\Seo\SeoModule;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class TopicController {

	/* ── Topics CRUD ─────────────────────────────────────── */

	public function index( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$topic_table = $wpdb->prefix . 'aime_seo_topics';

		$page     = max( 1, (int) $request->get_param( 'page' ) );
		$per_page = min( 100, max( 1, (int) ( $request->get_param( 'per_page' ) ?: 50 ) ) );
		$search   = sanitize_text_field( $request->get_param( 'search' ) ?? '' );
		$type     = sanitize_key( $request->get_param( 'topic_type' ) ?? '' );
		$status   = sanitize_key( $request->get_param( 'status' ) ?? '' );
		$parent   = $request->get_param( 'parent_id' );

		$where  = array( '1=1' );
		$values = array();

		if ( $search ) {
			$where[]  = 'name LIKE %s';
			$values[] = '%' . $wpdb->esc_like( $search ) . '%';
		}
		if ( $type ) {
			$where[]  = 'topic_type = %s';
			$values[] = $type;
		}
		if ( $status ) {
			$where[]  = 'status = %s';
			$values[] = $status;
		}
		if ( $parent !== null && $parent !== '' ) {
			$where[]  = 'parent_id = %d';
			$values[] = absint( $parent );
		}

		$where_sql = implode( ' AND ', $where );
		$offset    = ( $page - 1 ) * $per_page;

		if ( ! empty( $values ) ) {
			$total = (int) $wpdb->get_var( $wpdb->prepare(
				"SELECT COUNT(*) FROM %i WHERE {$where_sql}",
				$topic_table,
				...$values
			) );
			$items = $wpdb->get_results( $wpdb->prepare(
				"SELECT * FROM %i WHERE {$where_sql} ORDER BY priority ASC, created_at DESC LIMIT %d OFFSET %d",
				$topic_table,
				...array_merge( $values, array( $per_page, $offset ) )
			) );
		} else {
			$total = (int) $wpdb->get_var( $wpdb->prepare( "SELECT COUNT(*) FROM %i", $topic_table ) );
			$items = $wpdb->get_results( $wpdb->prepare(
				"SELECT * FROM %i ORDER BY priority ASC, created_at DESC LIMIT %d OFFSET %d",
				$topic_table,
				$per_page,
				$offset
			) );
		}

		return new \WP_REST_Response( array(
			'items'    => $items,
			'total'    => $total,
			'page'     => $page,
			'per_page' => $per_page,
			'pages'    => (int) ceil( $total / $per_page ),
		) );
	}

	public function store( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$p = $wpdb->prefix;

		$data = array(
			'name'              => sanitize_text_field( $request->get_param( 'name' ) ?? '' ),
			'description'       => sanitize_textarea_field( $request->get_param( 'description' ) ?? '' ),
			'topic_type'        => sanitize_key( $request->get_param( 'topic_type' ) ?? 'cluster' ),
			'parent_id'         => absint( $request->get_param( 'parent_id' ) ) ?: null,
			'status'            => sanitize_key( $request->get_param( 'status' ) ?? 'planned' ),
			'target_keyword_id' => absint( $request->get_param( 'target_keyword_id' ) ) ?: null,
			'wp_post_id'        => absint( $request->get_param( 'wp_post_id' ) ) ?: null,
			'content_brief'     => wp_kses_post( $request->get_param( 'content_brief' ) ?? '' ),
			'word_count_target' => absint( $request->get_param( 'word_count_target' ) ?: 1500 ),
			'priority'          => min( 5, max( 1, absint( $request->get_param( 'priority' ) ?: 3 ) ) ),
			'notes'             => sanitize_textarea_field( $request->get_param( 'notes' ) ?? '' ),
		);

		if ( empty( $data['name'] ) ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Topic name is required.', 'ai-marketing-expert' ),
			), 400 );
		}

		$topic_table = $wpdb->prefix . 'aime_seo_topics';
		$wpdb->insert( $topic_table, $data );
		$id = $wpdb->insert_id;

		if ( ! $id ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Failed to create topic.', 'ai-marketing-expert' ),
			), 500 );
		}

		$topic = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM %i WHERE id = %d",
			$topic_table,
			$id
		) );

		return new \WP_REST_Response( array( 'success' => true, 'data' => $topic ), 201 );
	}

	public function show( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$topic_table = $wpdb->prefix . 'aime_seo_topics';
		$link_table  = $wpdb->prefix . 'aime_seo_topic_links';
		$id          = (int) $request->get_param( 'id' );

		$topic = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM %i WHERE id = %d",
			$topic_table,
			$id
		) );

		if ( ! $topic ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Topic not found.', 'ai-marketing-expert' ),
			), 404 );
		}

		// Fetch child topics.
		$children = $wpdb->get_results( $wpdb->prepare(
			"SELECT * FROM %i WHERE parent_id = %d ORDER BY priority ASC",
			$topic_table,
			$id
		) );

		// Fetch links.
		$links = $wpdb->get_results( $wpdb->prepare(
			"SELECT * FROM %i WHERE source_topic_id = %d OR target_topic_id = %d",
			$link_table,
			$id,
			$id
		) );

		return new \WP_REST_Response( array(
			'success'  => true,
			'data'     => $topic,
			'children' => $children,
			'links'    => $links,
		) );
	}

	public function update( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$topic_table = $wpdb->prefix . 'aime_seo_topics';
		$id          = (int) $request->get_param( 'id' );

		$exists = $wpdb->get_var( $wpdb->prepare(
			"SELECT id FROM %i WHERE id = %d",
			$topic_table,
			$id
		) );

		if ( ! $exists ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Topic not found.', 'ai-marketing-expert' ),
			), 404 );
		}

		$data = array( 'updated_at' => current_time( 'mysql', true ) );

		$fields = array(
			'name'              => 'sanitize_text_field',
			'description'       => 'sanitize_textarea_field',
			'topic_type'        => 'sanitize_key',
			'status'            => 'sanitize_key',
			'notes'             => 'sanitize_textarea_field',
		);

		foreach ( $fields as $field => $sanitizer ) {
			$value = $request->get_param( $field );
			if ( $value !== null ) {
				$data[ $field ] = $sanitizer( $value );
			}
		}

		$int_fields = array( 'parent_id', 'target_keyword_id', 'wp_post_id', 'word_count_target', 'priority' );
		foreach ( $int_fields as $field ) {
			$value = $request->get_param( $field );
			if ( $value !== null ) {
				$data[ $field ] = absint( $value );
			}
		}

		$brief = $request->get_param( 'content_brief' );
		if ( $brief !== null ) {
			$data['content_brief'] = wp_kses_post( $brief );
		}

		$wpdb->update( $topic_table, $data, array( 'id' => $id ) );

		$topic = $wpdb->get_row( $wpdb->prepare(
			"SELECT * FROM %i WHERE id = %d",
			$topic_table,
			$id
		) );

		return new \WP_REST_Response( array( 'success' => true, 'data' => $topic ) );
	}

	public function destroy( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$topic_table = $wpdb->prefix . 'aime_seo_topics';
		$link_table  = $wpdb->prefix . 'aime_seo_topic_links';
		$id          = (int) $request->get_param( 'id' );

		$deleted = $wpdb->delete( $topic_table, array( 'id' => $id ) );

		if ( ! $deleted ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Topic not found or already deleted.', 'ai-marketing-expert' ),
			), 404 );
		}

		// Clean up links.
		$wpdb->query( $wpdb->prepare(
			"DELETE FROM %i WHERE source_topic_id = %d OR target_topic_id = %d",
			$link_table,
			$id,
			$id
		) );

		return new \WP_REST_Response( array( 'success' => true ) );
	}

	/* ── AI topical authority map generation ────────── */

	public function generate_map( \WP_REST_Request $request ): \WP_REST_Response {
		$max_topics = null;

		$niche   = sanitize_text_field( $request->get_param( 'niche' ) ?? '' );
		$pillar  = sanitize_text_field( $request->get_param( 'pillar_topic' ) ?? '' );

		if ( empty( $niche ) && empty( $pillar ) ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Niche or pillar topic is required.', 'ai-marketing-expert' ),
			), 400 );
		}

		$service = new TopicalAuthorityService();
		$result  = $service->generate_topical_map( $niche, $pillar, $max_topics );

		return new \WP_REST_Response( $result, $result['success'] ? 200 : 500 );
	}

	/**
	 * Topic usage counts and free limits.
	 */
	public function topic_usage(): \WP_REST_Response {
		return new \WP_REST_Response( array(
			'success' => true,
			'usage'   => array(
				'topics'       => aime_usage_payload( 'seo_topics', SeoModule::get_topic_count() ),
				'generate_map' => aime_usage_payload( 'seo_topic_map_generate_monthly', SeoModule::get_monthly_feature_count( 'topic_map_generate' ) ),
			),
		) );
	}

	/* ── Topic Links CRUD ────────────────────────────────── */

	public function get_links( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$link_table = $wpdb->prefix . 'aime_seo_topic_links';
		$topic_id   = absint( $request->get_param( 'topic_id' ) );

		if ( $topic_id ) {
			$links = $wpdb->get_results( $wpdb->prepare(
				"SELECT * FROM %i WHERE source_topic_id = %d OR target_topic_id = %d ORDER BY created_at DESC",
				$link_table,
				$topic_id,
				$topic_id
			) );
		} else {
			$links = $wpdb->get_results( $wpdb->prepare(
				"SELECT * FROM %i ORDER BY created_at DESC LIMIT 200",
				$link_table
			) );
		}

		return new \WP_REST_Response( array( 'items' => $links ) );
	}

	public function store_link( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$link_table = $wpdb->prefix . 'aime_seo_topic_links';

		$data = array(
			'source_topic_id' => absint( $request->get_param( 'source_topic_id' ) ),
			'target_topic_id' => absint( $request->get_param( 'target_topic_id' ) ),
			'link_type'       => sanitize_key( $request->get_param( 'link_type' ) ?? 'internal_link' ),
			'anchor_text'     => sanitize_text_field( $request->get_param( 'anchor_text' ) ?? '' ),
			'status'          => sanitize_key( $request->get_param( 'status' ) ?? 'planned' ),
		);

		if ( ! $data['source_topic_id'] || ! $data['target_topic_id'] ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Source and target topic IDs are required.', 'ai-marketing-expert' ),
			), 400 );
		}

		$wpdb->insert( $link_table, $data );

		return new \WP_REST_Response( array(
			'success' => true,
			'data'    => $wpdb->get_row( $wpdb->prepare(
				"SELECT * FROM %i WHERE id = %d",
				$link_table,
				$wpdb->insert_id
			) ),
		), 201 );
	}

	public function destroy_link( \WP_REST_Request $request ): \WP_REST_Response {
		global $wpdb;
		$id = (int) $request->get_param( 'id' );

		$deleted = $wpdb->delete( $wpdb->prefix . 'aime_seo_topic_links', array( 'id' => $id ) );

		if ( ! $deleted ) {
			return new \WP_REST_Response( array(
				'success' => false,
				'message' => __( 'Link not found.', 'ai-marketing-expert' ),
			), 404 );
		}

		return new \WP_REST_Response( array( 'success' => true ) );
	}
}

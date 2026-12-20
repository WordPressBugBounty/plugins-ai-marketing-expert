<?php
/**
 * Site Analytics Query Aggregation Service (Free Core).
 *
 * Aggregates Today, 3 Days, 7 Days, and 30 Days statistics from aime_analytics_hits.
 *
 * @package WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services
 */

namespace WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class AnalyticsQuery {

	/**
	 * Get hits table name with WP prefix.
	 *
	 * @return string
	 */
	public static function hits_table(): string {
		global $wpdb;
		return $wpdb->prefix . 'aime_analytics_hits';
	}

	/**
	 * Resolve UTC start/end timestamps for a period in site timezone.
	 *
	 * @param string $period 'today', '3days', '7days', '30days'.
	 * @return array{start_utc: string, end_utc: string, days: int, hourly: bool}
	 */
	public static function get_period_bounds( string $period ): array {
		$tz       = wp_timezone();
		$now_site = new \DateTimeImmutable( 'now', $tz );
		$utc      = new \DateTimeZone( 'UTC' );

		switch ( $period ) {
			case '3days':
				$start_site = $now_site->modify( '-2 days' )->setTime( 0, 0, 0 );
				$days       = 3;
				$hourly     = false;
				break;
			case '7days':
				$start_site = $now_site->modify( '-6 days' )->setTime( 0, 0, 0 );
				$days       = 7;
				$hourly     = false;
				break;
			case '30days':
				$start_site = $now_site->modify( '-29 days' )->setTime( 0, 0, 0 );
				$days       = 30;
				$hourly     = false;
				break;
			case 'today':
			default:
				$start_site = $now_site->setTime( 0, 0, 0 );
				$days       = 1;
				$hourly     = true;
				break;
		}

		$end_site = $now_site->setTime( 23, 59, 59 );

		return array(
			'start_utc' => $start_site->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'end_utc'   => $end_site->setTimezone( $utc )->format( 'Y-m-d H:i:s' ),
			'days'      => $days,
			'hourly'    => $hourly,
		);
	}

	/**
	 * Build full overview statistics for a Free period.
	 *
	 * @param string $period 'today', '3days', '7days', '30days'.
	 * @return array<string, mixed>
	 */
	public static function get_overview( string $period = 'today' ): array {
		$allowed = array( 'today', '3days', '7days', '30days' );
		if ( ! in_array( $period, $allowed, true ) ) {
			$period = 'today';
		}

		$bounds = self::get_period_bounds( $period );
		return self::query_range( $bounds['start_utc'], $bounds['end_utc'], $bounds['hourly'], $period );
	}

	/**
	 * Query aggregated metrics for any UTC date range.
	 *
	 * @param string $start_utc Start datetime (UTC).
	 * @param string $end_utc   End datetime (UTC).
	 * @param bool   $hourly    True for hourly chart buckets, false for daily.
	 * @param string $period    Period key.
	 * @return array<string, mixed>
	 */
	public static function query_range( string $start_utc, string $end_utc, bool $hourly, string $period ): array {
		global $wpdb;
		$table = self::hits_table();

		// Summary KPIs.
		$summary_row = $wpdb->get_row(
			$wpdb->prepare(
				'SELECT COUNT(DISTINCT visitor_hash) AS visitors,
				        COUNT(*) AS pageviews,
				        AVG(CASE WHEN duration > 0 THEN duration ELSE NULL END) AS avg_duration
				 FROM %i
				 WHERE created_at >= %s AND created_at <= %s',
				$table,
				$start_utc,
				$end_utc
			),
			ARRAY_A
		);

		$visitors     = (int) ( $summary_row['visitors'] ?? 0 );
		$pageviews    = (int) ( $summary_row['pageviews'] ?? 0 );
		$avg_duration = (int) round( (float) ( $summary_row['avg_duration'] ?? 0 ) );
		$ppv          = $visitors > 0 ? round( $pageviews / $visitors, 1 ) : 0;

		// Chart series.
		$tz     = wp_timezone();
		$offset = $tz->getOffset( new \DateTimeImmutable( 'now', $tz ) );
		$sign   = $offset >= 0 ? '+' : '-';
		$abs    = abs( $offset );
		$hh     = str_pad( (string) floor( $abs / 3600 ), 2, '0', STR_PAD_LEFT );
		$mm     = str_pad( (string) floor( ( $abs % 3600 ) / 60 ), 2, '0', STR_PAD_LEFT );
		$tz_str = "{$sign}{$hh}:{$mm}";

		$bucket_fmt = $hourly ? '%H' : '%Y-%m-%d';
		$chart_rows = $wpdb->get_results(
			$wpdb->prepare(
				"SELECT DATE_FORMAT(CONVERT_TZ(created_at, '+00:00', %s), %s) AS bucket,
				        COUNT(DISTINCT visitor_hash) AS visitors,
				        COUNT(*) AS pageviews
				 FROM %i
				 WHERE created_at >= %s AND created_at <= %s
				 GROUP BY bucket
				 ORDER BY bucket ASC",
				$tz_str,
				$bucket_fmt,
				$table,
				$start_utc,
				$end_utc
			),
			ARRAY_A
		);

		$bucket_map = array();
		if ( is_array( $chart_rows ) ) {
			foreach ( $chart_rows as $r ) {
				$b = (string) ( $r['bucket'] ?? '' );
				if ( $hourly ) {
					// Merge into 2-hour buckets (00:00, 02:00, ..., 22:00) for clean full-day line.
					$h2 = sprintf( '%02d:00', (int) floor( (int) $b / 2 ) * 2 );
					if ( ! isset( $bucket_map[ $h2 ] ) ) {
						$bucket_map[ $h2 ] = array( 'visitors' => 0, 'pageviews' => 0 );
					}
					$bucket_map[ $h2 ]['visitors']  += (int) ( $r['visitors'] ?? 0 );
					$bucket_map[ $h2 ]['pageviews'] += (int) ( $r['pageviews'] ?? 0 );
				} else {
					$bucket_map[ $b ] = array(
						'visitors'  => (int) ( $r['visitors'] ?? 0 ),
						'pageviews' => (int) ( $r['pageviews'] ?? 0 ),
					);
				}
			}
		}

		// Zero-fill every bucket so the trend line always spans cleanly edge-to-edge.
		$chart = array();
		if ( $hourly ) {
			for ( $h = 0; $h < 24; $h += 2 ) {
				$lbl     = sprintf( '%02d:00', $h );
				$chart[] = array(
					'label'     => $lbl,
					'visitors'  => $bucket_map[ $lbl ]['visitors'] ?? 0,
					'pageviews' => $bucket_map[ $lbl ]['pageviews'] ?? 0,
				);
			}
		} else {
			$days_count = '30days' === $period ? 30 : ( '7days' === $period ? 7 : 3 );
			$now_site   = new \DateTimeImmutable( 'now', $tz );
			for ( $i = $days_count - 1; $i >= 0; $i-- ) {
				$day_dt  = $now_site->modify( "-{$i} days" );
				$ymd     = $day_dt->format( 'Y-m-d' );
				$lbl     = 30 === $days_count ? $day_dt->format( 'd M' ) : $day_dt->format( 'D, d' );
				$chart[] = array(
					'label'     => $lbl,
					'visitors'  => $bucket_map[ $ymd ]['visitors'] ?? 0,
					'pageviews' => $bucket_map[ $ymd ]['pageviews'] ?? 0,
				);
			}
		}

		// Top Pages.
		$page_rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT page_url,
				        MAX(page_title) AS page_title,
				        COUNT(*) AS views,
				        COUNT(DISTINCT visitor_hash) AS visitors,
				        AVG(CASE WHEN duration > 0 THEN duration ELSE NULL END) AS avg_duration
				 FROM %i
				 WHERE created_at >= %s AND created_at <= %s
				 GROUP BY page_url
				 ORDER BY views DESC
				 LIMIT 15',
				$table,
				$start_utc,
				$end_utc
			),
			ARRAY_A
		);

		$top_pages = array();
		if ( is_array( $page_rows ) ) {
			foreach ( $page_rows as $row ) {
				$url   = (string) ( $row['page_url'] ?? '' );
				$title = (string) ( $row['page_title'] ?? '' );
				$path  = (string) ( wp_parse_url( $url, PHP_URL_PATH ) ?: '/' );
				$top_pages[] = array(
					'url'          => $url,
					'path'         => $path,
					'title'        => '' !== $title ? $title : $path,
					'views'        => (int) ( $row['views'] ?? 0 ),
					'visitors'     => (int) ( $row['visitors'] ?? 0 ),
					'avg_duration' => (int) round( (float) ( $row['avg_duration'] ?? 0 ) ),
				);
			}
		}

		// Traffic Sources / Referrers.
		$ref_rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT referrer_host,
				        COUNT(DISTINCT visitor_hash) AS visitors,
				        COUNT(*) AS pageviews
				 FROM %i
				 WHERE created_at >= %s AND created_at <= %s
				 GROUP BY referrer_host
				 ORDER BY visitors DESC, pageviews DESC
				 LIMIT 15',
				$table,
				$start_utc,
				$end_utc
			),
			ARRAY_A
		);

		$referrers = array();
		if ( is_array( $ref_rows ) ) {
			foreach ( $ref_rows as $row ) {
				$host = (string) ( $row['referrer_host'] ?? 'direct' );
				$v    = (int) ( $row['visitors'] ?? 0 );
				$referrers[] = array(
					'host'      => '' !== $host ? $host : 'direct',
					'label'     => ( 'direct' === $host || '' === $host ) ? __( 'Direct / None', 'ai-marketing-expert' ) : $host,
					'visitors'  => $v,
					'pageviews' => (int) ( $row['pageviews'] ?? 0 ),
					'share'     => $visitors > 0 ? round( ( $v / $visitors ) * 100, 1 ) : 0,
				);
			}
		}

		// Top Countries (Country only in Free).
		$country_rows = $wpdb->get_results(
			$wpdb->prepare(
				'SELECT country_code,
				        COUNT(DISTINCT visitor_hash) AS visitors,
				        COUNT(*) AS pageviews
				 FROM %i
				 WHERE created_at >= %s AND created_at <= %s
				 GROUP BY country_code
				 ORDER BY visitors DESC
				 LIMIT 15',
				$table,
				$start_utc,
				$end_utc
			),
			ARRAY_A
		);

		$countries = array();
		if ( is_array( $country_rows ) ) {
			foreach ( $country_rows as $row ) {
				$code = strtoupper( (string) ( $row['country_code'] ?? 'XX' ) );
				$v    = (int) ( $row['visitors'] ?? 0 );
				$countries[] = array(
					'code'      => $code,
					'name'      => GeoService::get_country_name( $code ),
					'flag'      => GeoService::get_country_flag( $code ),
					'visitors'  => $v,
					'pageviews' => (int) ( $row['pageviews'] ?? 0 ),
					'share'     => $visitors > 0 ? round( ( $v / $visitors ) * 100, 1 ) : 0,
				);
			}
		}

		return array(
			'period'    => $period,
			'summary'   => array(
				'visitors'        => $visitors,
				'pageviews'       => $pageviews,
				'avg_duration'    => $avg_duration,
				'pages_per_visit' => $ppv,
			),
			'chart'     => $chart,
			'top_pages' => $top_pages,
			'referrers' => $referrers,
			'countries' => $countries,
		);
	}
}

<?php
/**
 * Site Analytics Geo Service — zero-latency country resolution from server headers.
 *
 * @package WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services
 */

namespace WPSpace\AiMarketingExpert\Modules\SiteAnalytics\Services;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class GeoService {

	/**
	 * ISO 3166-1 alpha-2 country names.
	 *
	 * @var array<string, string>
	 */
	private static array $countries = array(
		'BD' => 'Bangladesh',
		'US' => 'United States',
		'GB' => 'United Kingdom',
		'CA' => 'Canada',
		'AU' => 'Australia',
		'DE' => 'Germany',
		'FR' => 'France',
		'IN' => 'India',
		'PK' => 'Pakistan',
		'NP' => 'Nepal',
		'LK' => 'Sri Lanka',
		'SG' => 'Singapore',
		'MY' => 'Malaysia',
		'AE' => 'United Arab Emirates',
		'SA' => 'Saudi Arabia',
		'NL' => 'Netherlands',
		'BR' => 'Brazil',
		'IT' => 'Italy',
		'ES' => 'Spain',
		'JP' => 'Japan',
		'CN' => 'China',
		'RU' => 'Russia',
		'ID' => 'Indonesia',
		'PH' => 'Philippines',
		'VN' => 'Vietnam',
		'TH' => 'Thailand',
		'TR' => 'Turkey',
		'EG' => 'Egypt',
		'ZA' => 'South Africa',
		'NG' => 'Nigeria',
		'SE' => 'Sweden',
		'NO' => 'Norway',
		'DK' => 'Denmark',
		'FI' => 'Finland',
		'PL' => 'Poland',
		'UA' => 'Ukraine',
		'MX' => 'Mexico',
		'AR' => 'Argentina',
		'CO' => 'Colombia',
		'CL' => 'Chile',
		'NZ' => 'New Zealand',
		'IE' => 'Ireland',
		'CH' => 'Switzerland',
		'BE' => 'Belgium',
		'AT' => 'Austria',
		'PT' => 'Portugal',
		'GR' => 'Greece',
		'CZ' => 'Czech Republic',
		'RO' => 'Romania',
		'HU' => 'Hungary',
		'KR' => 'South Korea',
		'IL' => 'Israel',
		'QA' => 'Qatar',
		'KW' => 'Kuwait',
		'OM' => 'Oman',
		'XX' => 'Unknown',
	);

	/**
	 * Detect 2-letter ISO country code from server/CDN headers (zero external APIs).
	 *
	 * @return string
	 */
	public static function detect_country_code(): string {
		$headers = array(
			'HTTP_CF_IPCOUNTRY',
			'HTTP_GEOIP_COUNTRY_CODE',
			'GEOIP_COUNTRY_CODE',
			'HTTP_X_VERCEL_IP_COUNTRY',
			'HTTP_X_COUNTRY_CODE',
			'HTTP_X_GEOIP_COUNTRY',
		);

		foreach ( $headers as $header ) {
			if ( ! empty( $_SERVER[ $header ] ) ) {
				$code = strtoupper( sanitize_text_field( wp_unslash( $_SERVER[ $header ] ) ) );
				if ( preg_match( '/^[A-Z]{2}$/', $code ) && 'T1' !== $code && 'XX' !== $code ) {
					return $code;
				}
			}
		}

		return 'XX';
	}

	/**
	 * Get human-readable country name.
	 *
	 * @param string $code 2-letter ISO code.
	 * @return string
	 */
	public static function get_country_name( string $code ): string {
		$code = strtoupper( trim( $code ) );
		if ( isset( self::$countries[ $code ] ) ) {
			return self::$countries[ $code ];
		}
		return 'XX' === $code ? __( 'Unknown / Local', 'ai-marketing-expert' ) : $code;
	}

	/**
	 * Convert 2-letter ISO code to Unicode flag emoji.
	 *
	 * @param string $code 2-letter ISO code.
	 * @return string
	 */
	public static function get_country_flag( string $code ): string {
		$code = strtoupper( trim( $code ) );
		if ( 2 !== strlen( $code ) || 'XX' === $code ) {
			return '🌐';
		}

		$c1 = ord( $code[0] );
		$c2 = ord( $code[1] );
		if ( $c1 < 65 || $c1 > 90 || $c2 < 65 || $c2 > 90 ) {
			return '🌐';
		}

		if ( function_exists( 'mb_chr' ) ) {
			return mb_chr( 0x1F1E6 + ( $c1 - 65 ), 'UTF-8' ) . mb_chr( 0x1F1E6 + ( $c2 - 65 ), 'UTF-8' );
		}

		return '🌐';
	}
}

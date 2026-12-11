<?php
/**
 * Email Validator — basic subscriber email quality checks.
 *
 * @package WPSpace\AiMarketingExpert
 */

namespace WPSpace\AiMarketingExpert;

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

class EmailValidator {

	public static function validate( string $email, string $source = 'admin', array $options = array() ) {
		$options = wp_parse_args( $options, array(
			'skip_invalid_format' => true,
			'skip_test_fake'      => true,
		) );
		$email = strtolower( trim( $email ) );

		if ( ! is_email( $email ) ) {
			return ! empty( $options['skip_invalid_format'] )
				? new \WP_Error( 'invalid_email', __( 'Invalid email format.', 'ai-marketing-expert' ) )
				: true;
		}

		$parts  = explode( '@', $email );
		$domain = $parts[1] ?? '';

		$blocked_domains = array(
			'localhost', 'local', 'example.com', 'example.org', 'example.net',
			'test.com', 'test.org', 'invalid.com', 'invalid.org', 'email.test',
			'mail.test', 'domain.test', 'foo.bar', 'sample.com', 'fake.com', 'noemail.com',
		);

		$blocked_domains = apply_filters( 'aime_blocked_email_domains', $blocked_domains, $source );

		if ( ! empty( $options['skip_test_fake'] ) && in_array( $domain, $blocked_domains, true ) ) {
			return new \WP_Error( 'fake_email', __( 'Please use a valid email address.', 'ai-marketing-expert' ) );
		}

		if ( ! empty( $options['skip_test_fake'] ) && strpos( $domain, '.' ) === false ) {
			return new \WP_Error( 'fake_email', __( 'Invalid email domain.', 'ai-marketing-expert' ) );
		}

		$blocked_tlds = array( '.local', '.localhost', '.test', '.invalid', '.example', '.internal' );
		foreach ( $blocked_tlds as $tld ) {
			if ( ! empty( $options['skip_test_fake'] ) && substr( $domain, -strlen( $tld ) ) === $tld ) {
				return new \WP_Error( 'fake_email', __( 'Please use a real email address.', 'ai-marketing-expert' ) );
			}
		}

		return apply_filters( 'aime_validate_email_advanced', true, $email, $source, $options );
	}

	public static function normalize_duplicate_email_key( string $email ): string {
		$email = strtolower( trim( $email ) );
		if ( strpos( $email, '@' ) === false ) {
			return $email;
		}
		list( $local, $domain ) = explode( '@', $email, 2 );
		if ( in_array( $domain, array( 'gmail.com', 'googlemail.com' ), true ) ) {
			$domain = 'gmail.com';
			$plus   = strpos( $local, '+' );
			if ( false !== $plus ) {
				$local = substr( $local, 0, $plus );
			}
			$local = str_replace( '.', '', $local );
		}
		return $local . '@' . $domain;
	}

	public static function is_suspicious_import_identity( string $identity ): bool {
		return (bool) apply_filters( 'aime_is_suspicious_import_identity', false, $identity );
	}

	public static function has_mailable_domain( string $domain ): bool {
		return (bool) apply_filters( 'aime_email_has_mailable_domain', true, $domain );
	}
}

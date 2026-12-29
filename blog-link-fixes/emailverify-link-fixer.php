<?php
/**
 * EmailVerify.io blog link fixer (EVLF-SNIPPET)
 *
 * Adds a page under Tools > Blog Link Fixer.
 * While EVLF_PREVIEW is true, nothing can be changed: the page only lists what would change.
 * After you have backed up the database and checked the list, set it to false to get an Apply button.
 *
 * WPCode adds the opening "<?php" itself: if the editor already shows one, don't paste a second.
 */

if ( ! defined( 'EVLF_PREVIEW' ) ) {
	define( 'EVLF_PREVIEW', true ); // <-- change true to false when you are ready to apply.
}

if ( is_admin() && ! class_exists( 'EVLF_Link_Fixer', false ) ) {

	class EVLF_Link_Fixer {

		const BACKUP = 'evlf_backup';
		const SITE   = 'https://www.emailverify.io';

		/** Loaded content: key => array( type, id, field, label, original, value ). */
		private $places = array();

		/** Result rows: array( item, where, link words, old URL, result, status ). */
		private $rows = array();

		public static function menu() {
			add_management_page( 'Blog Link Fixer', 'Blog Link Fixer', 'manage_options', 'evlf', array( __CLASS__, 'page' ) );
		}

		/**
		 * array( item number, page slug, link words, old URL, new URL ).
		 * A slug starting with "category/" is a category. An empty new URL removes the link and keeps its text.
		 */
		private static function rules() {
			$integrations = self::SITE . '/integrations/';
			$docs         = self::SITE . '/integrations/docs/';
			$finder       = self::SITE . '/services/email-finder/';
			$verify       = self::SITE . '/services/email-verify/';
			$bulk         = self::SITE . '/services/bulk-email-verification/';
			$invalid      = 'how-to-fix-an-invalid-email-address';
			$boost        = 'best-practices-to-boost-email-deliverability';

			return array(
				array( 1, 'emailverify-integration-with-hubspot-mailchimp-airtable', array( 'all integrations' ), $integrations, $docs ),
				array( 2, 'emailverify-help-you-reduce-bounce-rate', array( 'EmailVerify.io integrations' ), $integrations, $docs ),
				array( 3, 'category/technical-integration', array( 'integrations', '40+ other platforms', 'CRM or email marketing platform' ), $integrations, $docs ),
				array( 4, 'category/comparisons', array( '45+ integrations' ), $integrations, $docs ),
				array( 5, 'category/email-verification', array( '45+ integrations' ), $integrations, $docs ),
				array( 6, 'category/email-marketing', array( '40+ more' ), $integrations, $docs ),
				array( 7, 'category/email-deliverability', array( '40+ other platforms' ), $integrations, $docs ),
				array( 8, $invalid, array( 'real-time API', 'EmailVerify.io API' ), self::SITE . '/services/api/', self::SITE . '/api/' ),
				array( 9, $invalid, array( 'developer solutions' ), self::SITE . '/developers/', self::SITE . '/solutions/developers/' ),
				array( 10, $invalid, array( 'agency solutions' ), self::SITE . '/agencies/', self::SITE . '/solutions/agencies/' ),
				array( 11, 'reduce-spam-complaints', array( 'SPF' ), self::SITE . '/services/spf-checker/', self::SITE . '/tools/spf-checker/' ),
				array( 12, 'reduce-spam-complaints', array( 'DKIM' ), self::SITE . '/services/dkim-checker/', self::SITE . '/tools/dkim-checker/' ),
				array( 13, 'reduce-spam-complaints', array( 'DMARC' ), self::SITE . '/services/dmarc-checker/', self::SITE . '/tools/dmarc-checker/' ),
				// Item 14 is skipped on purpose: /tools/ does not exist yet. To fix it, choose a page and uncomment:
				// array( 14, 'category/compliance-and-security', array( 'checkers and generators' ), self::SITE . '/tools/', self::SITE . '/tools/dmarc-checker/' ),
				array( 15, 'how-to-verify-an-email-address', array( 'free email verifier' ), self::SITE . '/tools/free-email-verifier/', $verify ),
				array( 16, 'role-based-emails', array( 'hard bounces' ), 'https://docs.google.com/document/d/1FrOr_mAO39HR7QyP5Uo0SRG_ME3Guqcfb6hRNerTSg8/edit?usp=sharing', self::SITE . '/blog/hard-vs-soft-email-bounces/' ),
				array( 17, 'email-inbox-placement', array( 'Bulk verification' ), $finder, $bulk ),
				array( 18, 'blog-email-verification-vs-validation', array( 'Bulk verification' ), $finder, $bulk ),
				array( 19, 'b2b-email-validation-to-stop-bad-leads', array( 'bulk B2B email list verification' ), $finder, $bulk ),
				array( 20, 'smtp-check', array( 'bulk email verification' ), $finder, $bulk ),
				array( 21, 'verify-email-list-without-damaging-reputation', array( 'bulk verification plan' ), $verify, $bulk ),
				array( 22, 'email-throttling-guide', array( 'EmailVerify.io bulk verification' ), $verify, $bulk ),
				array( 23, 'cost-of-bad-email-data', array( 'EmailVerify.io bulk verification' ), $verify, $bulk ),
				array( 24, 'email-verification-accuracy', array( 'EmailVerify.io bulk verification' ), $verify, $bulk ),
				array( 25, 'why-emails-go-to-spam', array( 'EmailVerify.io bulk verification' ), $verify, $bulk ),
				array( 26, 'email-deliverability-best-practices', array( 'bulk verification' ), $verify, $bulk ),
				array( 27, 'why-dmarc-failures-happen', array( 'bulk email verification' ), $verify, $bulk ),
				array( 28, 'real-time-vs-bulk-email-verification', array( 'bulk verification service' ), $verify, $bulk ),
				array( 29, 'farewell-messages-to-boss', array( 'According to StoryTiling' ), 'https://storytiling.com/anthroinsights/farewell-for-a-boss-honoring-their-legacy', '' ),
				array( 30, 'what-if-you-send-email-to-full-inbox', array( 'Apple Support' ), 'https://support.apple.com/en-us/HT202303', 'https://support.apple.com/102198' ),
				array( 31, 'email-regex-validation', array( 'Email regex checker' ), 'https://regexr.com/', 'https://regex101.com/' ),
				array( 32, 'email-verification-services-usa', array( 'Clearout' ), 'https://share.google/HOVWlFJH8RJWPNhg4', 'https://clearout.io/' ),
				array( 33, $boost, array( 'Gmail' ), 'https://share.google/mjYwmvhpZFMzsDFZH', 'https://workspace.google.com/gmail/' ),
				array( 34, $boost, array( 'Outlook' ), 'https://share.google/Y1w4wnniTUCmp1R6R', 'https://www.microsoft.com/en-us/microsoft-365/outlook/email-and-calendar-software-microsoft-outlook' ),
				array( 35, $boost, array( 'Yahoo' ), 'https://share.google/vOzRSpaTuXNDv3LXi', 'https://www.yahoo.com/' ),
			);
		}

		/* ---------- Finding the content ---------- */

		private function add_post( $post ) {
			$key = 'post:' . $post->ID;
			if ( ! isset( $this->places[ $key ] ) ) {
				$this->places[ $key ] = array(
					'type'     => 'post',
					'id'       => (int) $post->ID,
					'field'    => $post->post_type,
					'label'    => ( 'tablepress_table' === $post->post_type ? 'Table: ' : 'Post: ' ) . $post->post_title,
					'original' => $post->post_content,
					'value'    => $post->post_content,
				);
			}
			return $key;
		}

		private function add_accordion( $id ) {
			$key  = 'meta:' . $id;
			$meta = get_post_meta( $id, 'sp_eap_upload_options', true );
			if ( ! is_array( $meta ) ) {
				return null;
			}
			if ( ! isset( $this->places[ $key ] ) ) {
				$this->places[ $key ] = array(
					'type'     => 'meta',
					'id'       => (int) $id,
					'field'    => 'sp_eap_upload_options',
					'label'    => 'FAQ: ' . get_the_title( $id ) . ' (accordion ' . $id . ')',
					'original' => $meta,
					'value'    => $meta,
				);
			}
			return $key;
		}

		private function add_term( $term ) {
			$key = 'term:' . $term->term_id;
			if ( ! isset( $this->places[ $key ] ) ) {
				$this->places[ $key ] = array(
					'type'     => 'term',
					'id'       => (int) $term->term_id,
					'field'    => $term->taxonomy,
					'label'    => 'Category description: ' . $term->name,
					'original' => $term->description,
					'value'    => $term->description,
				);
			}
			$keys = array( $key );
			// Some themes keep the category intro in term meta instead of the description.
			foreach ( (array) get_term_meta( $term->term_id ) as $name => $values ) {
				if ( 1 !== count( $values ) ) {
					continue;
				}
				$value = maybe_unserialize( $values[0] );
				if ( ! is_string( $value ) && ! is_array( $value ) ) {
					continue;
				}
				$mkey = 'termmeta:' . $term->term_id . ':' . $name;
				if ( ! isset( $this->places[ $mkey ] ) ) {
					$this->places[ $mkey ] = array(
						'type'     => 'termmeta',
						'id'       => (int) $term->term_id,
						'field'    => $name,
						'label'    => 'Category field "' . $name . '": ' . $term->name,
						'original' => $value,
						'value'    => $value,
					);
				}
				$keys[] = $mkey;
			}
			return $keys;
		}

		/** All places that make up one page: the post, its FAQs and its tables; or the category. Null if the page is missing. */
		private function places_for( $slug ) {
			if ( 0 === strpos( $slug, 'category/' ) ) {
				$term = get_term_by( 'slug', substr( $slug, 9 ), 'category', OBJECT, 'raw' );
				return $term ? $this->add_term( $term ) : null;
			}

			$posts = get_posts(
				array(
					'name'             => $slug,
					'post_type'        => array( 'post', 'page' ),
					'post_status'      => 'publish',
					'numberposts'      => 1,
					'suppress_filters' => true,
				)
			);
			if ( ! $posts ) {
				return null;
			}
			$keys    = array( $this->add_post( $posts[0] ) );
			$content = $posts[0]->post_content;

			// Easy Accordion FAQs, as a shortcode or as its block.
			preg_match_all( '/\[sp_easyaccordion\b[^\]]*\bid=["\']?(\d+)/i', $content, $short );
			preg_match_all( '/<!-- wp:sp-easy-accordion[^{]*\{[^}]*"shortcode":"?(\d+)/i', $content, $block );
			foreach ( array_unique( array_merge( $short[1], $block[1] ) ) as $id ) {
				$keys[] = $this->add_accordion( (int) $id );
			}

			// TablePress tables.
			if ( preg_match_all( '/\[table\b[^\]]*\bid=["\']?([A-Za-z0-9_-]+)/i', $content, $m ) ) {
				$tables = get_option( 'tablepress_tables' );
				$tables = is_string( $tables ) ? json_decode( $tables, true ) : $tables;
				foreach ( array_unique( $m[1] ) as $table_id ) {
					$post = isset( $tables['table_post'][ $table_id ] ) ? get_post( $tables['table_post'][ $table_id ] ) : null;
					if ( $post ) {
						$keys[] = $this->add_post( $post );
					}
				}
			}
			return array_values( array_filter( $keys ) );
		}

		/* ---------- Changing links ---------- */

		/** Compare URLs without scheme, "www.", trailing slash or HTML entities. */
		private static function norm( $url ) {
			$url = trim( html_entity_decode( $url, ENT_QUOTES | ENT_HTML5, 'UTF-8' ) );
			if ( preg_match( '#^/(?!/)#', $url ) ) {
				$url = self::SITE . $url;
			}
			return rtrim( preg_replace( '#^(https?:)?//(www\.)?#i', '', $url ), '/' );
		}

		private static function words( $html ) {
			$text = html_entity_decode( wp_strip_all_tags( $html ), ENT_QUOTES | ENT_HTML5, 'UTF-8' );
			return strtolower( trim( preg_replace( '/[\s\x{00A0}]+/u', ' ', $text ) ) );
		}

		/**
		 * Fix matching links in one piece of HTML. $words === null matches any link words.
		 * $found collects the link words changed; $done counts links that already go to the new URL.
		 */
		private static function fix_html( $html, $words, $old, $new, &$found, &$done ) {
			if ( false === stripos( $html, '<a' ) ) {
				return $html;
			}
			$result = preg_replace_callback(
				'#(<a\s(?:[^>]*?\s)?href\s*=\s*)(["\'])(.*?)\2([^>]*>)(.*?)(</a>)#is',
				function ( $m ) use ( $words, $old, $new, &$found, &$done ) {
					$text = self::words( $m[5] );
					if ( null !== $words && ! in_array( $text, $words, true ) ) {
						return $m[0];
					}
					$url = self::norm( $m[3] );
					if ( '' !== $new && self::norm( $new ) === $url ) {
						$done[] = $text;
					}
					if ( self::norm( $old ) !== $url ) {
						return $m[0];
					}
					$found[] = trim( wp_strip_all_tags( $m[5] ) );
					return '' === $new ? $m[5] : $m[1] . $m[2] . esc_url( $new ) . $m[2] . $m[4] . $m[5] . $m[6];
				},
				$html
			);
			return null === $result ? $html : $result;
		}

		/** Walk strings inside arrays, leaving everything else as it is. */
		private static function walk( $value, $fix ) {
			if ( is_string( $value ) ) {
				return $fix( $value );
			}
			if ( is_array( $value ) ) {
				foreach ( $value as $k => $v ) {
					$value[ $k ] = self::walk( $v, $fix );
				}
			}
			return $value;
		}

		private function fix_place( $key, $words, $old, $new, &$found, &$done ) {
			$place = &$this->places[ $key ];
			$fix   = function ( $html ) use ( $words, $old, $new, &$found, &$done ) {
				return self::fix_html( $html, $words, $old, $new, $found, $done );
			};
			$count = count( $found );
			if ( 'post' === $place['type'] && 'tablepress_table' === $place['field'] ) {
				$data = json_decode( $place['value'], true ); // TablePress keeps its cells as JSON.
				if ( is_array( $data ) ) {
					$data = self::walk( $data, $fix );
					$json = wp_json_encode( $data, defined( 'TABLEPRESS_JSON_OPTIONS' ) ? TABLEPRESS_JSON_OPTIONS : JSON_UNESCAPED_SLASHES );
					if ( count( $found ) > $count && $json ) {
						$place['value'] = $json;
					}
				}
				return;
			}
			$value = self::walk( $place['value'], $fix );
			if ( count( $found ) > $count ) {
				$place['value'] = $value;
			}
		}

		/** Work out every change in memory. Nothing is saved here. */
		private function plan() {
			foreach ( self::rules() as $rule ) {
				list( $item, $slug, $texts, $old, $new ) = $rule;

				$keys = $this->places_for( $slug );
				if ( null === $keys ) {
					$this->rows[] = array( $item, $slug, implode( ', ', $texts ), $old, 'Page not found on this site', 'missing' );
					continue;
				}
				foreach ( $texts as $text ) {
					$hits = 0;
					$ok   = 0;
					foreach ( $keys as $key ) {
						$found = array();
						$done  = array();
						$this->fix_place( $key, array( self::words( $text ) ), $old, $new, $found, $done );
						$ok += count( $done );
						if ( $found ) {
							$hits        += count( $found );
							$this->rows[] = array( $item, $this->places[ $key ]['label'], implode( ', ', $found ), $old, '' === $new ? 'Remove link, keep text' : $new, 'change' );
						}
					}
					if ( ! $hits ) {
						if ( '' === $new ) {
							$this->rows[] = array( $item, $slug, $text, $old, 'Link is already removed', 'ok' );
							continue;
						}
						$this->rows[] = $ok
							? array( $item, $slug, $text, $old, 'Already goes to the right page', 'ok' )
							: array( $item, $slug, $text, $old, 'Link not found. ' . $this->locate( $old ), 'missing' );
					}
				}
			}
			$this->plan_item_36();
		}

		/** Item 36: the old address always redirects to the new one, so it is safe to change wherever it appears. */
		private function plan_item_36() {
			global $wpdb;
			$old  = self::SITE . '/services/bulk-email-verify/';
			$new  = self::SITE . '/services/bulk-email-verification/';
			$like = '%' . $wpdb->esc_like( 'services/bulk-email-verify' ) . '%';
			$keys = array();

			// Posts that are already loaded must be read from memory, so changes to them are not lost.
			$ids = $wpdb->get_col( $wpdb->prepare( "SELECT ID FROM {$wpdb->posts} WHERE post_status = 'publish' AND post_type IN ('post','page','tablepress_table') AND post_content LIKE %s", $like ) );
			foreach ( $ids as $id ) {
				$keys[] = $this->add_post( get_post( $id ) );
			}
			$ids = $wpdb->get_col( $wpdb->prepare( "SELECT post_id FROM {$wpdb->postmeta} WHERE meta_key = 'sp_eap_upload_options' AND meta_value LIKE %s", $like ) );
			foreach ( $ids as $id ) {
				$keys[] = $this->add_accordion( (int) $id );
			}
			$ids = $wpdb->get_col( $wpdb->prepare( "SELECT term_id FROM {$wpdb->term_taxonomy} WHERE taxonomy = 'category' AND description LIKE %s", $like ) );
			foreach ( $ids as $id ) {
				$term = get_term( (int) $id, 'category', OBJECT, 'raw' );
				if ( $term && ! is_wp_error( $term ) ) {
					$keys = array_merge( $keys, $this->add_term( $term ) );
				}
			}

			foreach ( array_unique( array_filter( $keys ) ) as $key ) {
				$found = array();
				$done  = array();
				$this->fix_place( $key, null, $old, $new, $found, $done );
				if ( $found ) {
					$this->rows[] = array( 36, $this->places[ $key ]['label'], implode( ', ', $found ), $old, $new, 'change' );
				}
			}
			$this->rows[] = array( 36, 'Site footer', 'Bulk Email Verify', $old, 'Fix by hand in the shared site footer; this snippet does not change theme files', 'manual' );
		}

		/** For a link that was not where we expected: say where else its URL is stored. */
		private function locate( $url ) {
			global $wpdb;
			$like  = '%' . $wpdb->esc_like( self::norm( $url ) ) . '%';
			$where = array();
			// This snippet contains the URLs too, so skip any row that holds the snippet itself.
			$self = '%EVLF%';
			foreach ( $wpdb->get_results( $wpdb->prepare( "SELECT ID, post_type FROM {$wpdb->posts} WHERE post_type <> 'revision' AND post_content LIKE %s AND post_content NOT LIKE %s LIMIT 5", $like, $self ) ) as $r ) {
				$where[] = $r->post_type . ' ' . $r->ID;
			}
			foreach ( $wpdb->get_results( $wpdb->prepare( "SELECT post_id, meta_key FROM {$wpdb->postmeta} WHERE meta_value LIKE %s AND meta_value NOT LIKE %s LIMIT 5", $like, $self ) ) as $r ) {
				$where[] = 'field ' . $r->meta_key . ' of post ' . $r->post_id;
			}
			foreach ( $wpdb->get_col( $wpdb->prepare( "SELECT option_name FROM {$wpdb->options} WHERE option_value LIKE %s AND option_value NOT LIKE %s AND option_name <> %s AND option_name NOT LIKE %s LIMIT 5", $like, $self, self::BACKUP, '%transient%' ) ) as $name ) {
				$where[] = 'setting ' . $name;
			}
			return $where ? 'The same URL is stored in: ' . implode( '; ', $where ) . '.' : 'It is not in this blog\'s database, so it is probably in the theme files.';
		}

		/* ---------- Saving ---------- */

		/**
		 * Writes straight to the database so that WordPress does not strip HTML from
		 * category descriptions or change the "last modified" dates of posts.
		 */
		private static function save( $type, $id, $field, $value ) {
			global $wpdb;
			switch ( $type ) {
				case 'post':
					$ok = false !== $wpdb->update( $wpdb->posts, array( 'post_content' => $value ), array( 'ID' => $id ) );
					clean_post_cache( $id );
					if ( 'tablepress_table' === $field ) {
						self::clear_table_cache( $id );
					}
					return $ok;
				case 'term':
					$ok = false !== $wpdb->update( $wpdb->term_taxonomy, array( 'description' => $value ), array( 'term_id' => $id, 'taxonomy' => $field ) );
					clean_term_cache( $id, $field );
					return $ok;
				case 'meta':
					return false !== $wpdb->update( $wpdb->postmeta, array( 'meta_value' => maybe_serialize( $value ) ), array( 'post_id' => $id, 'meta_key' => $field ) )
						&& ( wp_cache_delete( $id, 'post_meta' ) || true );
				case 'termmeta':
					return false !== $wpdb->update( $wpdb->termmeta, array( 'meta_value' => maybe_serialize( $value ) ), array( 'term_id' => $id, 'meta_key' => $field ) )
						&& ( wp_cache_delete( $id, 'term_meta' ) || true );
			}
			return false;
		}

		private static function read( $type, $id, $field ) {
			switch ( $type ) {
				case 'post':
					$post = get_post( $id );
					return $post ? $post->post_content : null;
				case 'term':
					$term = get_term( $id, $field, OBJECT, 'raw' );
					return $term && ! is_wp_error( $term ) ? $term->description : null;
				case 'meta':
					return get_post_meta( $id, $field, true );
				case 'termmeta':
					return get_term_meta( $id, $field, true );
			}
			return null;
		}

		private static function clear_table_cache( $post_id ) {
			$tables = get_option( 'tablepress_tables' );
			$tables = is_string( $tables ) ? json_decode( $tables, true ) : $tables;
			if ( empty( $tables['table_post'] ) ) {
				return;
			}
			foreach ( $tables['table_post'] as $table_id => $id ) {
				if ( (int) $id === (int) $post_id ) {
					$list = 'tablepress_c_' . md5( (string) $table_id );
					foreach ( (array) json_decode( (string) get_transient( $list ), true ) as $name ) {
						delete_transient( $name );
					}
					delete_transient( $list );
				}
			}
		}

		private function apply() {
			$backup  = get_option( self::BACKUP, array() );
			$changed = array();
			foreach ( $this->places as $key => $p ) {
				if ( $p['value'] !== $p['original'] ) {
					$changed[ $key ] = $p;
					// Keep the oldest original, so Undo always goes back to the start.
					$backup[ $key ] = array(
						'type'     => $p['type'],
						'id'       => $p['id'],
						'field'    => $p['field'],
						'label'    => $p['label'],
						'original' => isset( $backup[ $key ] ) ? $backup[ $key ]['original'] : $p['original'],
						'value'    => $p['value'],
					);
				}
			}
			if ( ! $changed ) {
				return 'Nothing to change.';
			}
			// Save the undo copy first, and stop if it cannot be read back.
			update_option( self::BACKUP, $backup, false );
			wp_cache_delete( self::BACKUP, 'options' );
			if ( get_option( self::BACKUP ) !== $backup ) {
				return 'Stopped: the undo copy could not be saved, so nothing was changed.';
			}
			$failed = array();
			foreach ( $changed as $p ) {
				if ( ! self::save( $p['type'], $p['id'], $p['field'], $p['value'] ) ) {
					$failed[] = $p['label'];
				}
			}
			$message = ( count( $changed ) - count( $failed ) ) . ' places updated. Now clear your site cache.';
			return $failed ? $message . ' Could not save: ' . implode( '; ', $failed ) . '.' : $message;
		}

		private static function undo() {
			$left = array();
			$n    = 0;
			foreach ( get_option( self::BACKUP, array() ) as $key => $p ) {
				$now = self::read( $p['type'], $p['id'], $p['field'] );
				if ( $now === $p['original'] ) {
					continue;
				}
				// Do not overwrite anything edited since the fix was applied.
				if ( $now === $p['value'] && self::save( $p['type'], $p['id'], $p['field'], $p['original'] ) ) {
					++$n;
				} else {
					$left[ $key ] = $p;
				}
			}
			if ( $left ) {
				update_option( self::BACKUP, $left, false );
				return $n . ' places restored. Not restored, because they were edited since: ' . implode( '; ', wp_list_pluck( $left, 'label' ) ) . '.';
			}
			delete_option( self::BACKUP );
			return $n . ' places restored. Now clear your site cache.';
		}

		/* ---------- The admin page ---------- */

		public static function page() {
			if ( ! current_user_can( 'manage_options' ) ) {
				return;
			}
			$message = '';
			$action  = isset( $_POST['evlf_action'] ) ? sanitize_key( $_POST['evlf_action'] ) : '';
			if ( $action && ! EVLF_PREVIEW ) {
				check_admin_referer( 'evlf' );
				if ( 'apply' === $action ) {
					$run = new self();
					$run->plan();
					$message = $run->apply();
				} elseif ( 'undo' === $action ) {
					$message = self::undo();
				}
			}

			$plan = new self();
			$plan->plan();
			$count  = array_count_values( wp_list_pluck( $plan->rows, 5 ) );
			$counts = array_merge( array( 'change' => 0, 'ok' => 0, 'missing' => 0, 'manual' => 0 ), $count );
			$names  = array( 'change' => 'Will change', 'ok' => 'Already correct', 'missing' => 'Needs a look', 'manual' => 'Fix by hand' );
			$colors = array( 'change' => '#2271b1', 'ok' => '#008a20', 'missing' => '#b32d2e', 'manual' => '#996800' );

			echo '<div class="wrap"><h1>Blog Link Fixer</h1>';
			if ( $message ) {
				echo '<div class="notice notice-info"><p>' . esc_html( $message ) . '</p></div>';
			}
			echo '<p><strong>' . ( EVLF_PREVIEW ? 'Preview mode is on. Nothing has been changed.' : 'Preview mode is off. Links change only when you press Apply.' ) . '</strong></p>';
			echo '<p>';
			foreach ( $names as $status => $name ) {
				echo esc_html( $name . ': ' . $counts[ $status ] ) . ' &nbsp; ';
			}
			echo '</p><p>Item 14 is skipped until there is a /tools/ page or you choose a specific tool page.</p>';

			if ( ! EVLF_PREVIEW ) {
				echo '<form method="post">';
				wp_nonce_field( 'evlf' );
				if ( $counts['change'] ) {
					echo '<button class="button button-primary" name="evlf_action" value="apply" onclick="return confirm(\'Have you backed up the database? Apply the changes listed below?\')">Apply changes</button> ';
				}
				if ( get_option( self::BACKUP ) ) {
					echo '<button class="button" name="evlf_action" value="undo" onclick="return confirm(\'Put the old links back?\')">Undo</button>';
				}
				echo '</form><br>';
			}

			echo '<table class="widefat striped"><thead><tr><th>Item</th><th>Status</th><th>Where</th><th>Link words</th><th>Goes to now</th><th>Result</th></tr></thead><tbody>';
			foreach ( $plan->rows as $r ) {
				printf(
					'<tr><td>%d</td><td><strong style="color:%s">%s</strong></td><td>%s</td><td>%s</td><td style="word-break:break-all">%s</td><td style="word-break:break-all">%s</td></tr>',
					(int) $r[0],
					esc_attr( $colors[ $r[5] ] ),
					esc_html( $names[ $r[5] ] ),
					esc_html( $r[1] ),
					esc_html( $r[2] ),
					esc_html( 'ok' === $r[5] ? '-' : $r[3] ),
					esc_html( $r[4] )
				);
			}
			echo '</tbody></table></div>';
		}
	}

	add_action( 'admin_menu', array( 'EVLF_Link_Fixer', 'menu' ) );
}

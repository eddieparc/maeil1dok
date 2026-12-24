from unittest.mock import Mock, patch

from django.test import SimpleTestCase, override_settings

from accounts import views


def _google(audience):
    def get(url, **_kwargs):
        if url.endswith("/tokeninfo"):
            return Mock(status_code=200, json=lambda: audience)
        return Mock(
            status_code=200,
            json=lambda: {"sub": "g-1", "email": "a@example.com", "email_verified": True},
        )

    return patch("accounts.views.requests.get", side_effect=get)


@override_settings(GOOGLE_CLIENT_ID="our-client")
class GoogleTokenAudienceTests(SimpleTestCase):
    def test_token_issued_to_our_client_is_accepted(self):
        with _google({"aud": "our-client"}):
            self.assertEqual(views.get_google_user_info_by_token("t")["sub"], "g-1")

    def test_token_issued_to_another_client_is_rejected(self):
        with _google({"aud": "other-client"}), self.assertRaises(Exception):
            views.get_google_user_info_by_token("t")

    def test_unverifiable_token_is_rejected(self):
        with _google({"error": "invalid_token"}), self.assertRaises(Exception):
            views.get_google_user_info_by_token("t")

    @override_settings(GOOGLE_CLIENT_ID=None)
    def test_missing_client_configuration_is_rejected(self):
        with _google({"aud": None}), self.assertRaises(Exception):
            views.get_google_user_info_by_token("t")

# Drafts API
Used by the mobile app. Tests: `npm test`.

People sign in at the login service (a separate Go program). It sets the cookie `user` to `<name>.<signature>`, URL-encoded, where
the signature is the base64 HMAC-SHA256 of the name. Both programs share `LOGIN_SECRET`.

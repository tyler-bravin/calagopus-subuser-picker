# Changelog

All notable changes to this extension are documented here. Versions follow
[Semantic Versioning](https://semver.org/).

## [1.0.0] - 2026-12-08

First public release.

- Both the header **Create** button and the empty-state **Create Subuser** button (shown before a server has any subusers) open the picker.
- The **Create Subuser** email field searches existing accounts by username or email and shows each one's avatar, username and email.
- Typing an email with no match still works as before (the panel creates the account or shows its usual message).
- Admins with `users.read` can search every account. Everyone else only sees people they already share a server with.
- The server's owner, its existing subusers and the person searching are never suggested. Searches return at most 10 accounts.
- Searching needs the `subusers.create` permission on the server.

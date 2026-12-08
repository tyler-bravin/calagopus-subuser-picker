# Subuser Picker for Calagopus

[![Check](https://img.shields.io/github/actions/workflow/status/tyler-bravin/calagopus-subuser-picker/check.yml?style=for-the-badge&label=Check)](https://github.com/tyler-bravin/calagopus-subuser-picker/actions/workflows/check.yml)
[![Release](https://img.shields.io/github/v/release/tyler-bravin/calagopus-subuser-picker?style=for-the-badge)](https://github.com/tyler-bravin/calagopus-subuser-picker/releases/latest)
![Calagopus](https://img.shields.io/badge/Calagopus-1.2.10+-4C8DFF?style=for-the-badge)
![Rust](https://img.shields.io/badge/Rust-000000?style=for-the-badge&logo=rust&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)](LICENSE)

A small [Calagopus Panel](https://calagopus.com) extension for adding subusers without remembering anyone's email. The panel's **Create Subuser** form only has a plain email box, so you have to know the exact address of someone who already has an account. This turns that box into a search: type part of a username or email and pick the person from a list. If they aren't in it, type their email and it works the way it always did.

Package name: `dev.tylerbravin.subuserpicker` · Requires panel `>=1.2.10` · Tested on 1.2.11

<br>

<img src="./docs/screenshots/picker.png" alt="Create Subuser modal with the email field open, listing existing accounts with their avatar, username and email">

---

### ✨ Key Features
* **Search Existing Accounts**: The email field on **Server → Subusers → Create** lists matching accounts as you type, with their avatar, username and email. Picking one fills in their email.
* **Email Still Works**: Anything you type is sent exactly as before, so an address with no account still follows the panel's own rules: the account is created (when password login is on) or you get the panel's usual "must sign in first" message.
* **Private by Default**: Regular users only see people they already share a server with. Admins with the `users.read` permission can search every account on the panel. The field tells you which one you're getting.
* **Only Useful Suggestions**: The server's owner, its existing subusers and you are never listed. At most 10 results come back per search.
* **Same Permissions as the Panel**: Searching needs the `subusers.create` permission on that server, the same one creating a subuser needs. Everything else on the form (permissions, ignored files, captcha, subuser limit) is the panel's own.

---

### 💻 Technologies Used
* **Frontend**: TypeScript, React, Mantine, TanStack Query, using the panel's subusers page container registry
* **Backend**: Rust, Axum, SQLx (PostgreSQL), built against the panel's `shared` crate
* **CI**: GitHub Actions. Builds inside a real panel checkout and packs releases with `panel-rs extensions export`

---

### 🧠 How It Works

**Backend.** The extension adds one client API route:

```
GET /api/client/servers/{server}/extensions/dev.tylerbravin.subuserpicker/users?search=
```

It checks `subusers.create` on the server, then runs a single query matching `search` against usernames and emails (`ILIKE`, with `%`, `_` and `\` escaped so they match literally). Who can be returned depends on who is asking:

| Caller | Can see |
| --- | --- |
| Admin with `users.read` (or a full admin) | Every account |
| Everyone else | Owners of servers they're a subuser on, subusers of servers they own, and other subusers on servers they share |

In both cases the server's owner, its current subusers and the caller are left out. The response is `{ users: [{ uuid, username, email, avatar }], scope: "all" | "shared" }`.

**Frontend.** A props interceptor on the subusers page swaps the header **Create** button for one that opens this extension's modal. When the server has no subusers yet, the page shows a **Create Subuser** button in its empty state instead. A props interceptor on the panel's hookable `EmptyState` swaps that one too, only on the Subusers page, so every way in opens the picker. The modal is the panel's own Create Subuser form with the email box replaced by an autocomplete. It searches 250 ms after you stop typing, and it still submits through the panel's own `createSubuser` call.

---

### 🛠️ Installation

1. Download `dev_tylerbravin_subuserpicker.c7s.zip` from the [latest release](https://github.com/tyler-bravin/calagopus-subuser-picker/releases/latest). Each release also has a `.sha256` file to check the download against.
2. In the panel, go to **Admin → Extensions → Install extension** and upload the zip. The panel needs to run the `:heavy` image, which rebuilds itself with the extension.
3. Open a server's **Subusers** tab, press **Create** and start typing.

To build the zip yourself, zip the **contents** of this repository (not the folder):
```powershell
tar.exe -a -c -f dev_tylerbravin_subuserpicker.c7s.zip --exclude node_modules Metadata.toml backend frontend
```

---

### 📁 Project Layout
```
Metadata.toml                          package name, display name, minimum panel version
backend/Cargo.toml                     Rust crate (dependencies come from the panel's workspace)
backend/src/lib.rs                     registers the client server API route
backend/src/users.rs                   the account search and who-can-see-whom rule
frontend/src/index.tsx                 hooks the subusers page's Create and empty-state buttons
frontend/src/PickerCreateButton.tsx    the Create button (with the subuser limit check)
frontend/src/SubuserPickerModal.tsx    the Create Subuser form with the search field
```

---

### 🚀 Releasing
Every push runs the **Check** workflow, which builds the extension inside the latest panel release: frontend typecheck, lint, format and build, then `cargo fmt`, `clippy` and `test`.

1. Bump `version` in `backend/Cargo.toml`.
2. Add a `## [x.y.z] - date` section to [CHANGELOG.md](CHANGELOG.md).
3. Commit, then `git tag vX.Y.Z` and `git push --tags`.

The **Release** workflow packs the extension with the panel's own `panel-rs extensions export` and publishes a GitHub release with the zip, its `.sha256`, and that version's changelog as the notes.

---

### 📄 License
[MIT](LICENSE) © Tyler Bravin. See [CHANGELOG.md](CHANGELOG.md) for release history.

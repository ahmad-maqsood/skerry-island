# Notice

## Upstream project and modification history

Skerry is a modified derivative of [Fly Island](https://github.com/flyl1u/fly-island), originally created by **flyl1u**.

This version of Skerry includes modifications to the upstream project. **Modification notice date: 2026-11-22.** Skerry has been redesigned, extended, and is maintained separately. It is not an official continuation of, and is not endorsed by, the upstream Fly Island project.

The upstream project is licensed under the [GNU General Public License, version 3.0 (GPL-3.0)](https://www.gnu.org/licenses/gpl-3.0.html). Skerry's main application is distributed under GPL-3.0-only; see [LICENSE](LICENSE). The GPL applies to the covered work as a whole, subject to its terms.

## Separately licensed first-party components

The optional plugin workspace crates under `plugins/` declare the MIT License in their Cargo manifests. A copy of that license is provided in [plugins/LICENSE-MIT](plugins/LICENSE-MIT). These plugin crates are separate components; their declared MIT license does not change the GPL license of the main Skerry application.

## Third-party dependencies

Skerry uses third-party npm packages and Rust crates. Their copyright notices and license terms remain with their respective authors and projects. The project manifests and lockfiles identify dependency versions, but they are not a substitute for each dependency's license text or required notices.

Each release build generates `THIRD-PARTY-NOTICES.txt` from its own lockfiles with [`scripts/release/third-party-notices.mjs`](scripts/release/third-party-notices.mjs). It lists the npm packages and Rust crates that ship in the app and plugins, with their versions, licences, source addresses and the licence and notice files they carry. The GitHub installers and the Microsoft Store package include it, and it is attached to each GitHub release. Releases published before this was added do not have it.

A few packages ship no licence file of their own; the generator names them in its log, and the notices give their declared licence. This is an automated inventory, not a legal review.

## Bundled fonts

The desktop clock widget draws its date and time in **Quicksand** (Copyright 2019 The Quicksand Project Authors), packaged by `@fontsource/quicksand` and licensed under the SIL Open Font License 1.1; see [licenses/Quicksand-OFL.txt](licenses/Quicksand-OFL.txt). The big weekday letters are Skerry's own vector drawings, not a font.

## Source code for releases

For each published release, GitHub provides automatically generated source archives from the corresponding release tag on the [Skerry Releases](https://github.com/ahmad-maqsood/skerry-island/releases) page. The source for a distributed binary must correspond to the exact version of that binary, including relevant build scripts and configuration.


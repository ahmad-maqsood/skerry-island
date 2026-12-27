# Code signing

**Status: the GitHub installers are not yet Authenticode-signed.** The release workflow can sign them through [SignPath](https://signpath.io) once the project has an account. In-app updates are already verified with a separate minisign signature (see [updater.md](updater.md)). The Microsoft Store package is signed by the Store.

## Code signing policy

This is the policy Skerry will follow for signed releases.

- **What is signed:** only the installers built by the [Release workflow](../.github/workflows/release.yml) from this repository's source.
- **Committer, reviewer and approver:** [Ahmad Maqsood](https://github.com/ahmad-maqsood). Each release is approved by hand before it is signed.
- **Privacy:** what Skerry sends over the network, and when, is listed in the [README](../README.md#privacy-and-security).

## One-time setup

1. Turn on multi-factor authentication for your GitHub account.
2. Apply to [SignPath Foundation](https://signpath.org/terms), which signs open-source projects for free and decides whether to accept them. Its terms ask for this policy to be linked from the project's home and download pages, with its credit line ("Free code signing provided by SignPath.io, certificate by SignPath Foundation"). Add the line once you are accepted, and read the terms again then: they can change.
3. In SignPath, create the project `skerry-island` with the signing policy `release-signing`, add the GitHub.com trusted build system to it, and install the SignPath GitHub App on the repository.
4. Set the project's default artifact configuration to:

   ```xml
   <artifact-configuration xmlns="http://signpath.io/artifact-configuration/v1">
     <zip-file>
       <pe-file path="*-setup.exe">
         <authenticode-sign />
       </pe-file>
       <msi-file path="*.msi">
         <authenticode-sign />
       </msi-file>
     </zip-file>
   </artifact-configuration>
   ```

5. In the repository (**Settings → Secrets and variables → Actions**), add the secret `SIGNPATH_API_TOKEN` (a SignPath token that may submit requests) and the variable `SIGNPATH_ORGANIZATION_ID`. The variable switches signing on; delete it to switch signing off.

## Releasing with signing on

Run the Release workflow as usual with **Publish** ticked. It builds, uploads the installers to SignPath and waits up to an hour for you to approve the request there. It then checks both signatures, signs the files again for in-app updates, and publishes. If nobody approves in time, nothing is published; run the workflow again with the same version.

Trial builds are never signed.

## Limits

- Only the `.exe` and `.msi` installers are signed, not the program files inside them.
- Signing does not remove the SmartScreen prompt at once: Windows builds reputation for a certificate over time.
- The signing steps have not run against a real SignPath account. Check the first signed release on a clean PC (see [release-checklist.md](release-checklist.md)).

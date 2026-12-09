# CNV-103381 verification media

Screen recording of the read-only live-cluster UI verification for the `release-4.22`
backport of kubevirt-ui/kubevirt-plugin#4450 (PR #5314), using the `release-4.22`
plugin bundle served through an off-cluster console bridge.

Scenes:
1. `jade-smelt-35-template`: selecting the template makes no `/process` or
   `virtualmachinetemplaterequests` call; clicking Next shows the spinner and disabled
   footer, `/process` returns 200, and the wizard advances to Customization.
2. Template with required parameters: Next with an empty required parameter shows the
   "Missing field" alert (no `/process` call); typing a value clears the alert.

Nothing was created on the cluster.

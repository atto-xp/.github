# Source-free runner admission canary

This workflow distinguishes runner-admission failures from test failures
across AttoXP private repositories. It has no checkout, dependency install,
external network requests, private source, vendor snapshots or compiler
artifacts. Real GitHub Actions steps must execute, and a deliberately
failing negative control must be detected.

A job with steps=[] or steps=null is NOT evidence of executed tests.
For admission failures, the administrator should inspect GitHub Actions
job annotations, organization Actions permissions, plan/spending/billing,
runner pools, and workflow policy. Do not bypass source authorization by
mirroring private compiler code into a different organization.

This canary proves only runner admission. It does not prove a source Git
tree, official AttoLang compiler guest, native UI behavior or security.
Rerun exact PR heads on authorized runners and obtain independent reviews.

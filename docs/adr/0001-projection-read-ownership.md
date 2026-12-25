# Projection read ownership

Loan projection reads are owned by a projection-specific read Module that composes the existing Loan, Payment, and Reference Rate repositories. `useLoanData` depends on that Module rather than Dexie directly. The Module selects the active Loan first, then obtains Payments for that Loan and all globally applicable Reference Rates, preserving the existing first-Loan fallback and one combined loading state.

This keeps persistence details out of projection assembly and gives live projection snapshots a testable seam. The repository read methods remain usable for persistence and one-shot queries, while unrelated UI, import, and export flows stay unchanged. A reactive Repository interface is deferred until reuse requires it, and no extra Adapter is introduced until a second implementation exists.

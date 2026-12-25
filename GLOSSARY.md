# Loan Tracker

The domain language for tracking a single **Loan** and projecting its balance over time.

## Language

**Loan**:
A debt with an initial principal, a start date, and one or more **Rate Segments**.
_Avoid_: account, mortgage

**Payment**:
A dated amount paid toward a **Loan**.
_Avoid_: transaction, installment

**Rate Segment**:
A dated period during which a **Loan** accrues interest at a fixed rate or a floating spread over the **Reference Rate**.
_Avoid_: rate change, tier

**Reference Rate**:
A dated market rate (MRR) used as the base for floating **Rate Segments**.
_Avoid_: base rate

**Effective Rate**:
The fixed rate or Reference Rate plus spread that applies to a **Loan** on a given date.

**Loan projection**:
The combined result of projecting a **Loan** as of a date: its schedule entries, summary totals, payment log, current-rate display, and payoff prediction.
_Avoid_: amortization schedule, loan calculation, loan series

**Payment log**:
The dated **Payment** entries derived from a **Loan projection** schedule.

**Payoff prediction**:
An estimate of how long a **Loan** will take to repay and its confidence, based on recent **Payments**.
_Avoid_: payoff forecast, payoff estimate

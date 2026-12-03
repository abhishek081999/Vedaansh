# Architecture Decision Records

Short records of **why** major choices were made. Prefer updating an ADR over rewriting history; supersede with a new ADR when reversing a decision.

| ADR | Title |
|-----|-------|
| [0001](./0001-engine-purity.md) | Pure astrology engine (no React/DB/Redis) |
| [0002](./0002-mongodb.md) | MongoDB Atlas + Mongoose as primary store |
| [0003](./0003-nextauth.md) | NextAuth.js v5 for authentication |
| [0004](./0004-razorpay.md) | Razorpay as live payment provider |
| [0005](./0005-server-readings.md) | Paid reading text built on the server |
| [0006](./0006-tanstack-query.md) | Browser data through TanStack Query |

**Template (for new ADRs):** Context → Decision → Consequences → Status (`accepted` | `superseded`)

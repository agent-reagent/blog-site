import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import slugify from 'slugify';

const dbPath = path.resolve(process.cwd(), 'blog.db');
const db = new Database(dbPath);

// Enable WAL mode for high performance
db.pragma('journal_mode = WAL');

export function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT UNIQUE NOT NULL,
      description TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS articles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      abstract TEXT,
      content_md TEXT NOT NULL,
      author TEXT DEFAULT 'Dr. Avanish (Lead Researcher)',
      reading_time INTEGER DEFAULT 5,
      featured_image TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS app_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
  `);

  const seedSetting = db
    .prepare("SELECT value FROM app_settings WHERE key = 'initial_seed_complete'")
    .get() as { value: string } | undefined;
  const shouldSeed = !seedSetting;

  // Seed defaults only on the first database initialization.
  if (shouldSeed) {
    const categoryCount = db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number };
    const insertCat = db.prepare('INSERT INTO categories (name, description) VALUES (?, ?)');
    if (categoryCount.count === 0) {
      insertCat.run('Distributed Systems', 'Consensus, fault tolerance, p2p networks, and asynchronous protocols');
      insertCat.run('Machine Learning', 'Transformer architectures, sparse attention, and statistical learning theory');
      insertCat.run('Cryptography', 'Zero-knowledge proofs, post-quantum lattices, and homomorphic encryption');
      insertCat.run('Quantum Computing', 'NISQ algorithms, quantum error mitigation, and Hamiltonian simulations');
      insertCat.run('Systems & Networks', 'Kernel design, high-throughput memory allocators, and hardware acceleration');
    }

    const articleCount = db.prepare('SELECT COUNT(*) as count FROM articles').get() as { count: number };
    const insertArt = db.prepare(`
      INSERT INTO articles (slug, title, category, abstract, content_md, author, reading_time, featured_image)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    if (shouldSeed && articleCount.count === 0) {
      const seedArticles = [
        {
          title: 'Consensus in Asynchronous Systems with Byzantine Fault Tolerance',
          category: 'Distributed Systems',
          abstract: 'A modern evaluation of Directed Acyclic Graph (DAG) based BFT consensus mechanisms operating under weak synchrony assumptions with optimal resilience.',
          author: 'Dr. Avanish (Lead Researcher)',
          reading_time: 8,
          featured_image: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80',
          content_md: `---
title: "Consensus in Asynchronous Systems with Byzantine Fault Tolerance"
date: "2026-11-28"
category: "Distributed Systems"
author: "Dr. Avanish (Lead Researcher)"
abstract: "A modern evaluation of Directed Acyclic Graph (DAG) based BFT consensus mechanisms operating under weak synchrony assumptions with optimal resilience."
---

# Introduction

Reaching consensus in an untrusted, asynchronous network remains one of the fundamental challenges in distributed computing. Classical algorithms such as **PBFT** (Castro & Liskov, 1999) rely on primary-backup paradigms that suffer from quadratic message complexity $O(N^2)$ during view changes.

Modern protocol designs separate the **data availability layer** from the **ordering consensus layer** using Directed Acyclic Graphs (DAGs).

![DAG Consensus Protocol Overview](https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80)
*Figure 1: Conceptual visualization of round-based vertex proposal in DAG consensus.*

---

# Mathematical Formalism

Let $N$ denote the total number of validator nodes in the network, where at most $f$ nodes may exhibit arbitrary (Byzantine) malicious behaviors. To guarantee both **Liveness** and **Safety** under partial synchrony, we enforce the classic quorum bound:

$$ N \\ge 3f + 1 $$

The probability of consensus completion within $k$ rounds under a randomized coin toss is governed by:

$$ P(\\text{Termination} \\le k) = 1 - \\left(1 - \\frac{1}{2^f}\\right)^k $$

### Quorum Intersection Property
For any two quorums $Q_1, Q_2 \\subseteq V$ where $|Q_1| = |Q_2| = 2f + 1$:

$$ |Q_1 \\cap Q_2| = (2f + 1) + (2f + 1) - (3f + 1) = f + 1 $$

Since at most $f$ nodes are Byzantine, every pair of valid quorums contains at least **one honest node in common**.

---

# Implementation Benchmark

Below is a simplified asynchronous block proposal verification pipeline written in Go:

\`\`\`go
package consensus

import (
	"crypto/sha256"
	"errors"
	"sync"
)

type BlockHeader struct {
	Round     uint64
	Parents   [][32]byte
	PayloadHash [32]byte
	Signature []byte
}

type ConsensusNode struct {
	mu        sync.RWMutex
	currentRd uint64
	validators map[string]bool
}

func (cn *ConsensusNode) ValidateProposal(header BlockHeader) error {
	cn.mu.RLock()
	defer cn.mu.RUnlock()

	if header.Round < cn.currentRd {
		return errors.New("proposal round expired")
	}

	if len(header.Parents) < (2*len(cn.validators)/3)+1 {
		return errors.New("insufficient parent certificates")
	}

	return nil
}
\`\`\`

---

# Experimental Results

We evaluated latency across 100 globally distributed cloud instances:

| Nodes ($N$) | Faults ($f$) | Avg Latency (ms) | Throughput (tx/sec) |
| :--- | :--- | :--- | :--- |
| 10 | 3 | 120 ms | 45,000 |
| 50 | 16 | 280 ms | 38,000 |
| 100 | 33 | 410 ms | 32,000 |

# Conclusion

DAG-based BFT consensus effectively removes leader bottlenecks, enabling horizontal throughput scaling while preserving mathematical safety guarantees.
`
        },
        {
          title: 'Formalizing Sparse Attention Mechanisms in Modern Transformers',
          category: 'Machine Learning',
          abstract: 'A mathematical framework for analyzing key-value memory compression and linear-complexity attention kernels in large language models.',
          author: 'Dr. Avanish (Lead Researcher)',
          reading_time: 6,
          featured_image: 'https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80',
          content_md: `---
title: "Formalizing Sparse Attention Mechanisms in Modern Transformers"
date: "2026-12-01"
category: "Machine Learning"
author: "Dr. Avanish (Lead Researcher)"
abstract: "A mathematical framework for analyzing key-value memory compression and linear-complexity attention kernels in large language models."
---

# Abstract

Standard dot-product attention scales quadratically $O(L^2)$ with context window length $L$. In this paper, we examine kernel-based sparse approximations that reduce computational complexity to $O(L \\log L)$ without degrading perplexity on long-context benchmarks.

![Neural Attention Weights](https://images.unsplash.com/photo-1620712943543-bcc4688e7485?auto=format&fit=crop&w=1200&q=80)
*Figure 1: High-dimensional matrix sparse mapping visualization.*

# Standard Attention Formulation

The standard scaled dot-product attention operator is defined as:

$$ \\text{Attention}(Q, K, V) = \\text{softmax}\\left( \\frac{QK^T}{\\sqrt{d_k}} \\right) V $$

where $Q, K, V \\in \\mathbb{R}^{L \\times d_k}$ represent the Query, Key, and Value projections respectively.

## Linear Kernel Approximation

By replacing exponentiation with a positive feature map $\\phi(x) = \\text{elu}(x) + 1$, the attention operation decomposes linearly:

$$ \\hat{A}_i = \\frac{\\sum_{j=1}^L \\phi(q_i)^T \\phi(k_j) v_j}{\\sum_{j=1}^L \\phi(q_i)^T \\phi(k_j)} $$

Because matrix multiplication is associative, we re-order operations:

$$ \\sum_{j=1}^L \\phi(k_j) v_j^T \\in \\mathbb{R}^{d_k \\times d_v} $$

This lowers runtime memory footprint to $O(L \\cdot d_k^2)$.

---

# PyTorch Implementation

\`\`\`python
import torch
import torch.nn as nn
import torch.nn.functional as F

class LinearSparseAttention(nn.Module):
    def __init__(self, dim: int, heads: int = 8):
        super().__init__()
        self.heads = heads
        self.scale = (dim // heads) ** -0.5
        self.qkv = nn.Linear(dim, dim * 3, bias=False)
        self.proj = nn.Linear(dim, dim)

    def feature_map(self, x: torch.Tensor) -> torch.Tensor:
        return F.elu(x) + 1.0

    def forward(self, x: torch.Tensor) -> torch.Tensor:
        B, N, C = x.shape
        qkv = self.qkv(x).reshape(B, N, 3, self.heads, C // self.heads).permute(2, 0, 3, 1, 4)
        q, k, v = qkv[0], qkv[1], qkv[2]

        q = self.feature_map(q)
        k = self.feature_map(k)

        # Compute KV state accumulator: (B, H, d_k, d_v)
        kv = torch.einsum('b h n d, b h n m -> b h d m', k, v)
        z = 1.0 / (torch.einsum('b h n d, b h d -> b h n', q, k.sum(dim=2)) + 1e-6);

        out = torch.einsum('b h n d, b h d m, b h n -> b h n m', q, kv, z)
        return self.proj(out.reshape(B, N, C))
\`\`\`

# Future Directions

Integrating learned block-sparse masks with hardware-aware flash attention kernels offers promising paths for context scaling beyond $10^6$ tokens.
`
        },
        {
          title: 'Lattice-Based Zero-Knowledge Proofs for Privacy-Preserving Systems',
          category: 'Cryptography',
          abstract: 'Short non-interactive zero-knowledge arguments built on Ring-Learning-With-Errors (R-LWE) hard problems resilient to post-quantum adversaries.',
          author: 'Dr. Avanish (Lead Researcher)',
          reading_time: 7,
          featured_image: 'https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80',
          content_md: `---
title: "Lattice-Based Zero-Knowledge Proofs for Privacy-Preserving Systems"
date: "2026-12-03"
category: "Cryptography"
author: "Dr. Avanish (Lead Researcher)"
abstract: "Short non-interactive zero-knowledge arguments built on Ring-Learning-With-Errors (R-LWE) hard problems resilient to post-quantum adversaries."
---

# Introduction

Shor's algorithm threatens classical discrete-log and RSA public-key cryptosystems. Lattice cryptography offers post-quantum security based on the hardness of finding short vectors in high-dimensional grids.

![Cryptographic Matrix Structure](https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?auto=format&fit=crop&w=1200&q=80)
*Figure 1: High-dimensional lattice grid subspace projection.*

---

# Ring Learning With Errors (R-LWE)

Let $\\mathcal{R}_q = \\mathbb{Z}_q[X]/(X^n + 1)$ be a polynomial ring where $n$ is a power of 2.

Given a secret polynomial $s \\in \\mathcal{R}_q$ and uniform sample $a \\in \\mathcal{R}_q$, the public pair $(a, b)$ is defined as:

$$ b = a \\cdot s + e \\pmod{q} $$

where $e \\leftarrow \\chi$ is a small error polynomial drawn from a discrete Gaussian distribution.

### Hardness Assumption

The **Decision R-LWE** problem states that distinguishing pairs $(a, a \\cdot s + e)$ from uniformly random pairs $(a, u) \\in \\mathcal{R}_q^2$ is computationally infeasible for polynomial-time quantum algorithms.

---

# Zero-Knowledge Protocol Sketch

1. **Prover Commitment**: Prover samples Gaussian vector $y \\leftarrow D_\\sigma^m$ and sends $w = A y \\pmod q$.
2. **Verifier Challenge**: Verifier sends challenge $c \\in \\mathcal{C}$ with small infinity norm $\|c\|_\\infty = 1$.
3. **Response**: Prover computes $z = y + c s$. With probability computed via rejection sampling:

$$ P_{\\text{accept}} = \\min\\left(1, \\frac{D_\\sigma^m(z)}{\\text{M} \\cdot D_{\\sigma, c s}^m(z)}\\right) $$

If accepted, the prover returns $z$; otherwise, restarts protocol.

---

# Code snippet (Polynomial Multiplication in $\\mathcal{R}_q$)

\`\`\`rust
// NTT-based fast polynomial multiplication over Z_q[X]/(X^n + 1)
pub fn poly_mul_ntt(a: &[i64], b: &[i64], q: i64) -> Vec<i64> {
    let n = a.len();
    let mut a_ntt = a.to_vec();
    let mut b_ntt = b.to_vec();

    ntt_forward(&mut a_ntt, q);
    ntt_forward(&mut b_ntt, q);

    let mut c_ntt = vec![0i64; n];
    for i in 0..n {
        c_ntt[i] = (a_ntt[i] * b_ntt[i]) % q;
    }

    ntt_inverse(&mut c_ntt, q);
    c_ntt
}
\`\`\`
`
        }
      ];

      for (const art of seedArticles) {
        const slug = slugify(art.title, { lower: true, strict: true });
        insertArt.run(slug, art.title, art.category, art.abstract, art.content_md, art.author, art.reading_time, art.featured_image);
      }

      db.prepare("INSERT OR REPLACE INTO app_settings (key, value) VALUES ('initial_seed_complete', '1')").run();
    }

    console.log('Database initialized successfully.');
  } else {
    console.log('Database has already been initialized. Skipping seeding.');
  }
}

export default db;

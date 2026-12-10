---
title: "Cache-Friendly Data Structures: SoA, Flat Maps, and Arenas"
slug: "cache-friendly-data-structures"
date: "2026-10-19"
category: "Performance"
tags: [cpp, performance, memory, data-oriented]
featured: false
readMinutes: 6
excerpt: "Why pointer-chasing containers stall modern CPUs, and how contiguous arrays, Structure-of-Arrays layouts, and arena allocators restore throughput."
---

Clock speeds plateaued years ago, while the latency gap between an L1 cache hit (~1 ns) and a main-memory DRAM fetch (~80 ns) has only widened. As a result, **memory layout dominates algorithmic throughput** far more often than Big-O notation suggests.

## The Cost of Pointer Chasing

Standard node-based containers like `std::list`, `std::map`, and `std::unordered_map` allocate each element separately on the heap. Traversing a million nodes forces the hardware prefetcher to stall on unpredictable pointer dereferences.

Compare two ways of storing 100,000 game or simulation entities:

```cpp
// Array of Structures (AoS): pulls cold fields into cache lines
struct EntityAoS {
  float x, y, vx, vy;
  std::string debugName;
  std::array<char, 64> metadata;
};

// Structure of Arrays (SoA): packs hot math fields contiguously
struct EntitiesSoA {
  std::vector<float> x, y, vx, vy;
  std::vector<std::string> debugName;
};
```

When an update loop integrates positions (`x[i] += vx[i] * dt`), the **SoA layout** streams dense 64-byte chunks of `float` values directly into L1 cache and unlocks automatic SIMD vectorization.

## Prefer Flat Associative Containers

Before reaching for `std::map` or `std::unordered_map`, measure whether an open-addressing flat hash map or a sorted `std::vector` (binary searched via `std::lower_bound`) outperforms it. For small-to-medium lookup tables under a few thousand entries, linear or binary search over contiguous memory frequently beats hashed node lookups.

## Monotonic Arenas for Short-Lived Graphs

When parsing requests, building ASTs, or running frame-scoped computations, allocating thousands of tiny nodes via `malloc` fragments the heap. A **monotonic arena** (such as `std::pmr::monotonic_buffer_resource`) turns allocation into pointer bumping and frees everything in `O(1)` when the request finishes:

```cpp
std::array<std::byte, 64 * 1024> stackBuf;
std::pmr::monotonic_buffer_resource arena(stackBuf.data(), stackBuf.size());
std::pmr::vector<std::pmr::string> tokens(&arena);

tokens.emplace_back("identifier");
tokens.emplace_back("operator");
// Zero individual free() calls when arena leaves scope
```

> [!WARNING]
> Monotonic arenas do not reclaim individual deleted elements mid-flight; pair them with clear phase boundaries such as per-request or per-frame lifetimes.

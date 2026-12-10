---
title: "Lock-Free SPSC Ring Buffers in Practice"
slug: "lock-free-ring-buffers-in-practice"
date: "2026-11-10"
category: "Systems"
tags: [cpp, concurrency, lock-free, performance]
featured: false
readMinutes: 7
excerpt: "Designing a wait-free single-producer single-consumer queue in C++20 with cache-line padding and acquire-release memory ordering."
---

When passing telemetry events, audio frames, or network packets between two dedicated threads, a mutex-protected `std::queue` often spends more CPU cycles on kernel contention and lock bookkeeping than on copying the payload itself.

A **Single-Producer Single-Consumer (SPSC)** ring buffer eliminates locks entirely—requiring only two atomic indices and careful attention to **memory ordering** and **false sharing**.

## Avoiding False Sharing Across CPU Cores

Modern x86 and Apple Silicon CPUs transfer memory in 64-byte cache lines. If the producer's `writeIdx_` and the consumer's `readIdx_` sit on the same cache line, every write by one core invalidates the cache line on the other core.

C++17 provides `std::hardware_destructive_interference_size` (typically 64 bytes) to isolate hot atomic indices:

```cpp
template <typename T, std::size_t Capacity>
class SpscRingBuffer {
  static_assert((Capacity & (Capacity - 1)) == 0, "Capacity must be a power of two");

  alignas(64) std::atomic<std::size_t> writeIdx_{0};
  alignas(64) std::atomic<std::size_t> readIdx_{0};
  alignas(64) std::array<T, Capacity> buffer_{};
```

## Acquire-Release Semantics Without `seq_cst`

Because only the producer mutates `writeIdx_` and only the consumer mutates `readIdx_`, we never need expensive atomic read-modify-write instructions (`fetch_add` or `compare_exchange`). Plain loads and stores with `acquire` / `release` ordering suffice:

```cpp
public:
  bool push(const T& item) noexcept {
    const auto w = writeIdx_.load(std::memory_order_relaxed);
    const auto next = (w + 1) & (Capacity - 1);
    if (next == readIdx_.load(std::memory_order_acquire)) {
      return false; // buffer full
    }
    buffer_[w] = item;
    writeIdx_.store(next, std::memory_order_release);
    return true;
  }

  bool pop(T& out) noexcept {
    const auto r = readIdx_.load(std::memory_order_relaxed);
    if (r == writeIdx_.load(std::memory_order_acquire)) {
      return false; // buffer empty
    }
    out = buffer_[r];
    readIdx_.store((r + 1) & (Capacity - 1), std::memory_order_release);
    return true;
  }
};
```

## Key Invariants to Verify

- **Power-of-two capacity**: replaces expensive integer modulo (`%`) with a single bitwise mask (`& (Capacity - 1)`).
- **One sentinel slot**: keeping one slot empty distinguishes *full* (`next == r`) from *empty* (`r == w`) without an extra atomic counter.
- **Cached shadow indices**: in ultra-hot loops, each thread can cache the remote thread's last observed index locally and only perform an `acquire` load when the cached bound is reached.

> [!TIP]
> Always benchmark SPSC queues under realistic core-pinning conditions (`taskset` or QoS classes) and run ThreadSanitizer (`-fsanitize=thread`) during CI to verify memory-ordering assumptions.

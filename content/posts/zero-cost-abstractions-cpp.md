---
title: "Zero-Cost Abstractions in C++: Myth, Reality, and Assembly"
slug: "zero-cost-abstractions-cpp"
date: "2026-09-28"
category: "Systems"
tags: [cpp, compiler, performance, abstractions]
featured: false
readMinutes: 5
excerpt: "Separating genuinely zero-overhead C++ abstractions like span and constexpr from hidden costs like type erasure, exceptions, and virtual calls."
---

Bjarne Stroustrup's foundational rule for C++ is simple: *what you don't use, you don't pay for; and what you do use, you couldn't hand-code any better.* In practice, abstractions earn that "zero-cost" label only when the compiler can see through them at compile time.

## Abstractions That Truly Vanish at `-O2`

- **`std::span<const T>`**: passes a pointer and size in two registers with no heap allocation or ownership overhead.
- **`std::string_view`**: slices substrings in `O(1)` without copying buffers.
- **Strongly typed wrappers (`enum class` or thin structs)**: enforce domain invariants at compile time and compile down to a single scalar register.

```cpp
struct Milliseconds {
  std::uint64_t count;
  constexpr Milliseconds operator+(Milliseconds rhs) const noexcept {
    return {count + rhs.count};
  }
};
```

In optimized assembly, `Milliseconds` generates the exact same `add` instruction as raw `uint64_t`, while preventing accidental addition of seconds and milliseconds.

## Where Hidden Costs Creep In

1. **Inlining barriers across translation units**: defining tiny getters in `.cpp` files without LTO prevents constant folding.
2. **`std::function` heap allocations**: capturing large state inside `std::function` can trigger small-buffer overflow onto the heap and an indirect call.
3. **Debug build ergonomics**: deep template ranges pipelines can compile cleanly to optimal assembly at `-O3` yet run noticeably slower at `-O0` during local debugging.

## A Practical Rule of Thumb

Write expressive types first, inspect the generated assembly on hot paths with Compiler Explorer or `objdump`, and reserve manual unrolling for measured bottlenecks.
